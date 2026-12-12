// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {BaseTest} from "../BaseTest.sol";
import {MergedMath} from "../../src/libraries/MergedMath.sol";

contract ProtocolFuzzTest is BaseTest {
    /// @notice Fuzzes collateral deposit, borrow, time elapsed, partial repay, and repayMax
    ///         verifying debt settlement, interest conservation, and collateral release.
    function testFuzz_BorrowAccruePartialAndFullRepay(
        uint256 supplyAmt,
        uint256 collateralRaw,
        uint256 borrowBpsOfPower,
        uint256 elapsedSeconds,
        uint256 partialRepayBps
    ) public {
        supplyAmt = bound(supplyAmt, 1_000e6, 200_000e6);
        collateralRaw = bound(collateralRaw, 10e18, 500e18);
        borrowBpsOfPower = bound(borrowBpsOfPower, 500, 9_500); // 5% to 95% of max borrow power
        elapsedSeconds = bound(elapsedSeconds, 1 hours, 365 days);
        partialRepayBps = bound(partialRepayBps, 100, 8_000); // 1% to 80% partial repay

        _supply(aaplVault, supplier1, supplyAmt);
        _depositCollateral(MARKET_AAPL, borrower1, address(mAAPL), collateralRaw);

        uint256 maxBorrow = positionManager.getPositionSummary(MARKET_AAPL, borrower1).maxBorrowAssets;
        uint256 borrowAmt = (maxBorrow * borrowBpsOfPower) / MergedMath.BPS;
        if (borrowAmt == 0) return;

        vm.prank(borrower1);
        positionManager.borrow(MARKET_AAPL, borrowAmt);

        // Warp and refresh feed
        vm.warp(block.timestamp + elapsedSeconds);
        vm.prank(governance);
        aaplFeed.updateAnswer(200e8);

        uint256 accruedDebt = positionManager.getUserDebt(MARKET_AAPL, borrower1);
        assertGe(accruedDebt, borrowAmt);

        // Mint enough USDC to borrower1 to cover arbitrary fuzzed interest
        vm.prank(governance);
        usdc.mint(borrower1, accruedDebt + 10_000e6);

        uint256 partialAmt = (accruedDebt * partialRepayBps) / MergedMath.BPS;
        if (partialAmt > 0 && partialAmt < accruedDebt) {
            vm.startPrank(borrower1);
            usdc.approve(address(aaplPool), partialAmt);
            positionManager.repay(MARKET_AAPL, partialAmt);
            vm.stopPrank();
            assertGt(positionManager.getUserDebt(MARKET_AAPL, borrower1), 0);
        }

        // Full repay via repayMax sets debt to strictly zero
        uint256 remaining = positionManager.getUserDebt(MARKET_AAPL, borrower1);
        vm.startPrank(borrower1);
        usdc.approve(address(aaplPool), remaining + 100e6);
        positionManager.repayMax(MARKET_AAPL);
        vm.stopPrank();

        assertEq(positionManager.scaledDebtOf(MARKET_AAPL, borrower1), 0);
        assertEq(positionManager.getUserDebt(MARKET_AAPL, borrower1), 0);
        assertEq(aaplPool.totalBorrows(), 0);

        // Reserve + supplier interest accrued == total interest accrued
        assertEq(
            aaplPool.cumulativeReserveAccrued() + aaplPool.cumulativeSupplierInterestAccrued(),
            aaplPool.cumulativeInterestAccrued()
        );

        // Full collateral withdrawable after debt == 0
        vm.prank(borrower1);
        positionManager.withdrawCollateral(MARKET_AAPL, address(mAAPL), collateralRaw);
        assertEq(collateralVault.rawCollateralOf(MARKET_AAPL, borrower1, address(mAAPL)), 0);

        // Pool cash backs supplier + reserve claims
        assertGe(usdc.balanceOf(address(aaplPool)), aaplPool.totalCash());
    }
}
