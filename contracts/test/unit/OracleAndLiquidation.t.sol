// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {BaseTest} from "../BaseTest.sol";
import {IPositionManager} from "../../src/interfaces/IPositionManager.sol";
import {PositionManager} from "../../src/positions/PositionManager.sol";
import {LiquidationEngine} from "../../src/liquidation/LiquidationEngine.sol";
import {MergedMath} from "../../src/libraries/MergedMath.sol";

contract OracleAndLiquidationTest is BaseTest {
    /// @notice Stale oracle, invalid answers, corporate-action halts, and sequencer downtime
    ///         block borrowing, risky withdrawals, and liquidations while preserving repay (Invariant #12).
    function test_OracleFailSafeAndSequencerDowntime() public {
        _supply(aaplVault, supplier1, 100_000e6);
        _depositCollateral(MARKET_AAPL, borrower1, address(mAAPL), 100e18);

        vm.prank(borrower1);
        positionManager.borrow(MARKET_AAPL, 5_000e6);

        // 1. Stale oracle (> ORACLE_MAX_AGE = 3600s) blocks new borrowing & risky withdrawal
        vm.warp(block.timestamp + ORACLE_MAX_AGE + 1);
        assertFalse(oracleAdapter.getPrice(address(mAAPL)).valid);

        vm.prank(borrower1);
        vm.expectRevert(PositionManager.InvalidOracle.selector);
        positionManager.borrow(MARKET_AAPL, 100e6);

        vm.prank(borrower1);
        vm.expectRevert(PositionManager.InvalidOracle.selector);
        positionManager.withdrawCollateral(MARKET_AAPL, address(mAAPL), 1e18);

        // Repayment and collateral top-up still work during oracle outage!
        _depositCollateral(MARKET_AAPL, borrower1, address(mAAPL), 5e18);
        vm.startPrank(borrower1);
        usdc.approve(address(aaplPool), 1_000e6);
        positionManager.repay(MARKET_AAPL, 1_000e6);
        vm.stopPrank();

        // 2. Refresh oracle, then take L2 sequencer DOWN
        vm.prank(governance);
        aaplFeed.updateAnswer(200e8);
        assertTrue(oracleAdapter.getPrice(address(mAAPL)).valid);

        vm.prank(governance);
        sequencerFeed.setSequencerStatus(true, block.timestamp);
        assertFalse(oracleAdapter.isSequencerUp());
        assertFalse(oracleAdapter.getPrice(address(mAAPL)).valid);

        vm.prank(borrower1);
        vm.expectRevert(PositionManager.InvalidOracle.selector);
        positionManager.borrow(MARKET_AAPL, 100e6);

        // Bring sequencer UP -> still blocked during 3600s grace period
        vm.prank(governance);
        sequencerFeed.setSequencerStatus(false, block.timestamp);
        assertFalse(oracleAdapter.isSequencerUp());

        vm.warp(block.timestamp + SEQUENCER_GRACE + 1);
        vm.prank(governance);
        aaplFeed.updateAnswer(200e8);
        assertTrue(oracleAdapter.isSequencerUp());
        assertTrue(oracleAdapter.getPrice(address(mAAPL)).valid);

        // 3. Negative/zero oracle answer invalidates feed
        vm.prank(governance);
        aaplFeed.updateAnswer(0);
        assertFalse(oracleAdapter.getPrice(address(mAAPL)).valid);

        // 4. Corporate-action halt invalidates feed
        vm.prank(governance);
        aaplFeed.updateAnswer(200e8);
        vm.prank(pauser);
        oracleAdapter.setOracleStatus(address(mAAPL), false, true);
        assertFalse(oracleAdapter.getPrice(address(mAAPL)).valid);
    }

    /// @notice Market pause blocks new borrows while keeping repayments open (Invariant #13).
    function test_PausedMarketBlocksBorrowButAllowsRepay() public {
        _supply(aaplVault, supplier1, 100_000e6);
        _depositCollateral(MARKET_AAPL, borrower1, address(mAAPL), 100e18);

        vm.prank(borrower1);
        positionManager.borrow(MARKET_AAPL, 5_000e6);

        vm.prank(pauser);
        registry.setMarketPaused(MARKET_AAPL, true, false);

        vm.prank(borrower1);
        vm.expectRevert(PositionManager.BorrowingPaused.selector);
        positionManager.borrow(MARKET_AAPL, 100e6);

        // Repayment still works while borrowing is paused
        vm.startPrank(borrower1);
        usdc.approve(address(aaplPool), 10_000e6);
        positionManager.repayMax(MARKET_AAPL);
        vm.stopPrank();
        assertEq(positionManager.getUserDebt(MARKET_AAPL, borrower1), 0);
    }

    /// @notice Healthy position cannot be liquidated (Invariant #14); sharp price drop enables
    ///         bounded atomic liquidation enforcing close factor and incentive cap (Invariant #15).
    function test_LiquidationEligibilityAndBoundedSeizure() public {
        _supply(aaplVault, supplier1, 100_000e6);
        // 100 mAAPL @ $200 = $20,000; borrow 10,500 USDC (LTV 52.5%, HF = 14,000 / 10,500 = 1.333)
        _depositCollateral(MARKET_AAPL, borrower1, address(mAAPL), 100e18);
        vm.prank(borrower1);
        positionManager.borrow(MARKET_AAPL, 10_500e6);

        // Healthy position reverts liquidation (Invariant #14)
        vm.startPrank(liquidator);
        usdc.approve(address(aaplPool), 50_000e6);
        vm.expectRevert(LiquidationEngine.PositionHealthy.selector);
        liquidationEngine.liquidate(MARKET_AAPL, borrower1, address(mAAPL), 2_000e6, 0);
        vm.stopPrank();

        // Price drops from $200 -> $140: collateral = $14,000, liqPower = $9,800 < $10,500 debt (HF = 0.933)
        vm.prank(governance);
        aaplFeed.updateAnswer(140e8);

        IPositionManager.PositionSummary memory unhealthy =
            positionManager.getPositionSummary(MARKET_AAPL, borrower1);
        assertLt(unhealthy.healthFactorWad, MergedMath.WAD);

        // Even if liquidator asks to repay full 10,500 USDC, close factor (50%) caps repayment at 5,250 USDC
        uint256 liqAaplBefore = mAAPL.balanceOf(liquidator);
        vm.prank(liquidator);
        (uint256 actualRepaid, uint256 seizedRaw) =
            liquidationEngine.liquidate(MARKET_AAPL, borrower1, address(mAAPL), 10_500e6, 0);

        assertEq(actualRepaid, 5_250e6);
        assertEq(mAAPL.balanceOf(liquidator) - liqAaplBefore, seizedRaw);

        // Invariant #15: Seized USD value must NEVER exceed actualRepaid * (1 + 5% bonus)
        (uint256 seizedUsdWad, bool valid,) = oracleAdapter.getCollateralValueUsd(address(mAAPL), seizedRaw);
        assertTrue(valid);
        uint256 maxAllowedSeizeUsdWad = MergedMath.toWad(actualRepaid, 6) * 10_500 / 10_000;
        assertLe(seizedUsdWad, maxAllowedSeizeUsdWad);

        // Position health improved after partial liquidation
        IPositionManager.PositionSummary memory afterLiq =
            positionManager.getPositionSummary(MARKET_AAPL, borrower1);
        assertGt(afterLiq.healthFactorWad, unhealthy.healthFactorWad);
    }

    /// @notice Never liquidate using stale oracle prices even if position was unhealthy before outage.
    function test_NoLiquidationDuringOracleOutage() public {
        _supply(aaplVault, supplier1, 100_000e6);
        _depositCollateral(MARKET_AAPL, borrower1, address(mAAPL), 100e18);
        vm.prank(borrower1);
        positionManager.borrow(MARKET_AAPL, 10_500e6);

        // Drop price so HF < 1.0
        vm.prank(governance);
        aaplFeed.updateAnswer(140e8);

        // Advance time past ORACLE_MAX_AGE without updating feed -> oracle is now stale
        vm.warp(block.timestamp + ORACLE_MAX_AGE + 1);

        vm.startPrank(liquidator);
        usdc.approve(address(aaplPool), 10_000e6);
        vm.expectRevert(LiquidationEngine.InvalidOracle.selector);
        liquidationEngine.liquidate(MARKET_AAPL, borrower1, address(mAAPL), 2_000e6, 0);
        vm.stopPrank();
    }
}
