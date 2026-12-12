// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {BaseTest} from "../BaseTest.sol";
import {IPositionManager} from "../../src/interfaces/IPositionManager.sol";
import {PositionManager} from "../../src/positions/PositionManager.sol";
import {LendingPool} from "../../src/market/LendingPool.sol";
import {ProtocolReserve} from "../../src/reserve/ProtocolReserve.sol";
import {MockB20Token} from "../../src/mocks/MockB20Token.sol";
import {MergedMath} from "../../src/libraries/MergedMath.sol";

/// @notice Malicious ERC-20 attempting reentrancy on transferFrom to verify Invariant #19.
contract ReentrantMockToken is ERC20 {
    PositionManager public target;
    bytes32 public marketId;
    bool public attackEnabled;

    constructor(PositionManager _target, bytes32 _marketId) ERC20("Reentrant B20", "rB20") {
        target = _target;
        marketId = _marketId;
    }

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }

    function setAttackEnabled(bool enabled) external {
        attackEnabled = enabled;
    }

    function transferFrom(address from, address to, uint256 value) public override returns (bool) {
        if (attackEnabled) {
            attackEnabled = false;
            target.depositCollateral(marketId, address(this), 1e18);
        }
        return super.transferFrom(from, to, value);
    }
}

contract IsolatedAndPortfolioTest is BaseTest {
    /// @notice Full borrower + supplier lifecycle: deposit, borrow, interest accrual, partial repay,
    ///         repayMax (zero dust), full collateral withdrawal, and supplier yield withdrawal.
    ///         Covers Invariants #1, #3, #4, #5, #6, #7, #8, #9, #10, #11, #20.
    function test_FullIsolatedBorrowerAndSupplierLifecycle() public {
        // 1. Supplier deposits 100,000 USDC into isolated mAAPL market vault
        uint256 shares = _supply(aaplVault, supplier1, 100_000e6);
        assertEq(shares, 100_000e6);
        assertEq(aaplPool.totalCash(), 100_000e6);
        assertEq(aaplPool.availableLiquidity(), 100_000e6);
        assertEq(aaplVault.totalAssets(), 100_000e6);

        // 2. Borrower deposits 100 mAAPL ($200/share -> $20,000 collateral; 55% LTV -> $11,000 max borrow)
        _depositCollateral(MARKET_AAPL, borrower1, address(mAAPL), 100e18);
        IPositionManager.PositionSummary memory s0 = positionManager.getPositionSummary(MARKET_AAPL, borrower1);
        assertEq(s0.collateralValueUsdWad, 20_000e18);
        assertEq(s0.borrowPowerUsdWad, 11_000e18);
        assertEq(s0.liquidationPowerUsdWad, 14_000e18);
        assertEq(s0.maxBorrowAssets, 11_000e6);
        assertEq(s0.healthFactorWad, type(uint256).max);
        assertTrue(s0.oracleValid);

        // Invariant #4: Borrowing above max LTV ($11,001) reverts
        vm.prank(borrower1);
        vm.expectRevert(PositionManager.ExceedsBorrowPower.selector);
        positionManager.borrow(MARKET_AAPL, 11_001e6);

        // 3. Borrower borrows 10,000 USDC (HF = 14,000 / 10,000 = 1.40)
        uint256 borrowerUsdcBefore = usdc.balanceOf(borrower1);
        vm.prank(borrower1);
        positionManager.borrow(MARKET_AAPL, 10_000e6);
        assertEq(usdc.balanceOf(borrower1) - borrowerUsdcBefore, 10_000e6);
        assertEq(aaplPool.availableLiquidity(), 90_000e6);
        assertEq(aaplVault.maxWithdraw(supplier1), 90_000e6);

        // Invariant #5 & #6: Withdrawing collateral that breaches Max LTV / health reverts
        vm.prank(borrower1);
        vm.expectRevert(PositionManager.ExceedsBorrowPower.selector);
        positionManager.withdrawCollateral(MARKET_AAPL, address(mAAPL), 20e18);

        // Safe small withdrawal (5 mAAPL -> $19,000 collateral -> $10,450 borrow power >= $10,000 debt) succeeds
        vm.prank(borrower1);
        positionManager.withdrawCollateral(MARKET_AAPL, address(mAAPL), 5e18);
        assertEq(collateralVault.rawCollateralOf(MARKET_AAPL, borrower1, address(mAAPL)), 95e18);

        // 4. Advance 180 days (keep oracle fresh) to demonstrate open-ended interest accrual
        vm.warp(block.timestamp + 180 days);
        vm.prank(governance);
        aaplFeed.updateAnswer(200e8);

        uint256 debtAfter180d = positionManager.getUserDebt(MARKET_AAPL, borrower1);
        assertGt(debtAfter180d, 10_000e6);

        // Supplier share claim increased strictly from borrower interest (minus 10% reserve)
        uint256 supplierAssetsAfter180d = aaplVault.convertToAssets(shares);
        assertGt(supplierAssetsAfter180d, 100_000e6);

        // 5. Partial repayment reduces debt without releasing collateral (Invariant #9)
        vm.startPrank(borrower1);
        usdc.approve(address(aaplPool), 4_000e6);
        uint256 partialRepaid = positionManager.repay(MARKET_AAPL, 4_000e6);
        vm.stopPrank();
        assertEq(partialRepaid, 4_000e6);
        assertEq(collateralVault.rawCollateralOf(MARKET_AAPL, borrower1, address(mAAPL)), 95e18);
        assertLt(positionManager.getUserDebt(MARKET_AAPL, borrower1), debtAfter180d);

        // Invariant #11: Reserve + Supplier interest accrued == total interest accrued
        assertEq(
            aaplPool.cumulativeReserveAccrued() + aaplPool.cumulativeSupplierInterestAccrued(),
            aaplPool.cumulativeInterestAccrued()
        );

        // 6. Full repayment via repayMax() settles exact debt to 0 (Invariant #7)
        uint256 remainingBefore = positionManager.getUserDebt(MARKET_AAPL, borrower1);
        vm.startPrank(borrower1);
        usdc.approve(address(aaplPool), remainingBefore + 100e6);
        uint256 settled = positionManager.repayMax(MARKET_AAPL);
        vm.stopPrank();
        assertEq(settled, remainingBefore);
        assertEq(positionManager.scaledDebtOf(MARKET_AAPL, borrower1), 0);
        assertEq(positionManager.getUserDebt(MARKET_AAPL, borrower1), 0);
        assertEq(aaplPool.totalBorrows(), 0);

        // 7. Full repayment unlocks all remaining collateral (Invariant #8)
        vm.prank(borrower1);
        positionManager.withdrawCollateral(MARKET_AAPL, address(mAAPL), 95e18);
        assertEq(collateralVault.rawCollateralOf(MARKET_AAPL, borrower1, address(mAAPL)), 0);
        assertEq(mAAPL.balanceOf(borrower1), 1_000e18);

        // 8. Supplier redeems all shares and receives principal + realized 90% share of borrower interest
        uint256 supplierUsdcBefore = usdc.balanceOf(supplier1);
        vm.prank(supplier1);
        uint256 redeemedAssets = aaplVault.redeem(shares, supplier1, supplier1);
        assertEq(usdc.balanceOf(supplier1) - supplierUsdcBefore, redeemedAssets);
        assertGt(redeemedAssets, 100_000e6);

        // 9. Protocol reserve sweeps its 10% share and respects governance timelock + floor
        uint256 swept = aaplPool.sweepReserves();
        assertGt(swept, 0);
        assertEq(usdc.balanceOf(address(protocolReserve)), swept);
        assertEq(protocolReserve.reservesByMarket(MARKET_AAPL), swept);

        vm.startPrank(governance);
        protocolReserve.setReserveFloor(swept / 2);
        // Exceeding floor reverts
        vm.expectRevert(ProtocolReserve.BelowReserveFloor.selector);
        protocolReserve.proposeWithdrawal(governance, swept);

        bytes32 proposalId = protocolReserve.proposeWithdrawal(governance, swept / 2);
        // Executing before timelock reverts
        vm.expectRevert(ProtocolReserve.TimelockNotElapsed.selector);
        protocolReserve.executeWithdrawal(proposalId);

        vm.warp(block.timestamp + 1 days);
        protocolReserve.executeWithdrawal(proposalId);
        vm.stopPrank();
    }

    /// @notice Liquidity constraint & borrow cap enforcement (Invariants #1, #2, #3, #10).
    function test_LiquidityAndCapConstraints() public {
        // Supply 5,000 USDC
        _supply(aaplVault, supplier1, 5_000e6);
        // Deposit 100 mAAPL ($20,000 -> $11,000 borrow power, but only $5,000 cash exists)
        _depositCollateral(MARKET_AAPL, borrower1, address(mAAPL), 100e18);

        // Cannot borrow more than pool liquidity (Invariant #3)
        vm.prank(borrower1);
        vm.expectRevert(LendingPool.InsufficientLiquidity.selector);
        positionManager.borrow(MARKET_AAPL, 5_001e6);

        // Borrow entire 5,000 USDC -> 100% utilization, 0 free withdrawal liquidity
        vm.prank(borrower1);
        positionManager.borrow(MARKET_AAPL, 5_000e6);
        assertEq(aaplPool.availableLiquidity(), 0);
        assertEq(aaplVault.maxWithdraw(supplier1), 0);

        // Supplier withdrawal must revert when pool liquidity is fully borrowed
        vm.prank(supplier1);
        vm.expectRevert();
        aaplVault.withdraw(1e6, supplier1, supplier1);

        // Supply more cash and test borrowCap enforcement (Invariant #2)
        vm.prank(marketAdmin);
        registry.updateMarket(MARKET_AAPL, 1_000_000e6, 6_000e6, CLOSE_FACTOR_BPS);
        _supply(aaplVault, supplier2, 50_000e6);

        vm.prank(borrower1);
        vm.expectRevert(LendingPool.BorrowCapExceeded.selector);
        positionManager.borrow(MARKET_AAPL, 1_001e6);
    }

    /// @notice Unified portfolio multi-asset borrowing, concentration caps, full-portfolio withdrawal
    ///         simulation, and single-asset oracle fail-safe.
    function test_UnifiedPortfolioMultiAssetAndConcentrationCap() public {
        _supply(portfolioVault, supplier1, 200_000e6);

        // Deposit ONLY 100 mAAPL ($20,000) into portfolio (60% concentration cap -> $12,000 eligible * 55% = $6,600)
        _depositCollateral(MARKET_PORTFOLIO, borrower1, address(mAAPL), 100e18);
        IPositionManager.PositionSummary memory singleAsset =
            positionManager.getPositionSummary(MARKET_PORTFOLIO, borrower1);
        assertEq(singleAsset.collateralValueUsdWad, 20_000e18);
        assertEq(singleAsset.borrowPowerUsdWad, 6_600e18);

        // Now diversify by depositing 166.666... mNVDA (~$20,000 -> total $40,000; 50%/50% < 60% cap!)
        // Both assets now count 100% toward borrowing power:
        // mAAPL: $20,000 * 55% = $11,000; mNVDA: $20,000 * 50% = $10,000 -> total $21,000 borrow power!
        uint256 nvdaAmount = uint256(20_000e18) / 120; // 166.6666...e18
        _depositCollateral(MARKET_PORTFOLIO, borrower1, address(mNVDA), nvdaAmount);

        IPositionManager.PositionSummary memory balanced =
            positionManager.getPositionSummary(MARKET_PORTFOLIO, borrower1);
        assertApproxEqAbs(balanced.collateralValueUsdWad, 40_000e18, 1e15);
        assertApproxEqAbs(balanced.borrowPowerUsdWad, 21_000e18, 1e15);

        // Borrow 18,000 USDC against the diversified portfolio
        vm.prank(borrower1);
        positionManager.borrow(MARKET_PORTFOLIO, 18_000e6);

        // Attempting to withdraw all mNVDA would collapse borrow power to $6,600 < $18,000 -> must revert!
        vm.prank(borrower1);
        vm.expectRevert(PositionManager.ExceedsBorrowPower.selector);
        positionManager.withdrawCollateral(MARKET_PORTFOLIO, address(mNVDA), nvdaAmount);

        // If ONE asset's oracle (mNVDA) becomes paused/invalid, portfolio fails closed for new borrows
        vm.prank(pauser);
        oracleAdapter.setOracleStatus(address(mNVDA), true, false);

        vm.prank(borrower1);
        vm.expectRevert(PositionManager.InvalidOracle.selector);
        positionManager.borrow(MARKET_PORTFOLIO, 100e6);

        // Repayment MUST still succeed even when one portfolio oracle is invalid
        vm.startPrank(borrower1);
        usdc.approve(address(portfolioPool), 5_000e6);
        positionManager.repay(MARKET_PORTFOLIO, 5_000e6);
        vm.stopPrank();
        assertEq(positionManager.getUserDebt(MARKET_PORTFOLIO, borrower1), 13_000e6);
    }

    /// @notice B20 multiplier semantics: no double-counting on total-return feeds, proper scaling on underlying feeds (Invariant #16).
    function test_B20MultiplierSemanticsAndNoDoubleCounting() public {
        _depositCollateral(MARKET_AAPL, borrower1, address(mAAPL), 10e18);
        _depositCollateral(MARKET_NVDA, borrower1, address(mNVDA), 10e18);

        // Before split (multiplier = 1.0):
        // mAAPL = 10 * $200 = $2,000
        // mNVDA = 10 * $120 = $1,200
        assertEq(positionManager.getPositionSummary(MARKET_AAPL, borrower1).collateralValueUsdWad, 2_000e18);
        assertEq(positionManager.getPositionSummary(MARKET_NVDA, borrower1).collateralValueUsdWad, 1_200e18);

        // Simulate 2:1 corporate action (multiplier = 2.0) on BOTH tokens
        vm.startPrank(governance);
        mAAPL.setMultiplier(2e18);
        mNVDA.setMultiplier(2e18);
        vm.stopPrank();

        // Vault raw balance stays 10e18, while share-equivalent scaled balance reflects 20e18 cleanly!
        assertEq(collateralVault.rawCollateralOf(MARKET_AAPL, borrower1, address(mAAPL)), 10e18);
        assertEq(collateralVault.scaledCollateralOf(MARKET_AAPL, borrower1, address(mAAPL)), 20e18);
        assertEq(collateralVault.rawCollateralOf(MARKET_NVDA, borrower1, address(mNVDA)), 10e18);
        assertEq(collateralVault.scaledCollateralOf(MARKET_NVDA, borrower1, address(mNVDA)), 20e18);

        // mAAPL uses priceIncludesMultiplier = true -> NO double-counting (value stays $2,000 until feed updates)
        assertEq(positionManager.getPositionSummary(MARKET_AAPL, borrower1).collateralValueUsdWad, 2_000e18);

        // mNVDA uses priceIncludesMultiplier = false -> share-equivalent doubles USD value to $2,400!
        assertEq(positionManager.getPositionSummary(MARKET_NVDA, borrower1).collateralValueUsdWad, 2_400e18);
    }

    /// @notice Counterfeit token reusing exact ticker symbol is rejected (Invariant #17).
    function test_FakeTokenWithSameSymbolIsRejected() public {
        assertEq(keccak256(bytes(fakeAAPL.symbol())), keccak256(bytes(mAAPL.symbol())));
        assertTrue(address(fakeAAPL) != address(mAAPL));

        vm.startPrank(borrower1);
        fakeAAPL.approve(address(collateralVault), 10e18);
        vm.expectRevert(PositionManager.AssetNotSupported.selector);
        positionManager.depositCollateral(MARKET_AAPL, address(fakeAAPL), 10e18);
        vm.stopPrank();
    }

    /// @notice Failed B20 transfer / transfer-policy pause reverts state cleanly (Invariant #18).
    function test_B20TransferPauseRevertsStateChanges() public {
        vm.prank(governance);
        mAAPL.setTransfersPaused(true);

        vm.startPrank(borrower1);
        mAAPL.approve(address(collateralVault), 10e18);
        vm.expectRevert(MockB20Token.TransfersArePaused.selector);
        positionManager.depositCollateral(MARKET_AAPL, address(mAAPL), 10e18);
        vm.stopPrank();

        assertEq(collateralVault.rawCollateralOf(MARKET_AAPL, borrower1, address(mAAPL)), 0);
    }

    /// @notice Reentrancy callback attempt during collateral deposit is blocked (Invariant #19).
    function test_ReentrancyAttackBlocked() public {
        ReentrantMockToken evil = new ReentrantMockToken(positionManager, MARKET_PORTFOLIO);
        evil.mint(borrower1, 100e18);

        vm.startPrank(marketAdmin);
        registry.allowlistAsset(address(evil), false, 5_000, 6_500, 500, 10_000, 0, "Test Reentrant");
        registry.addPortfolioAsset(MARKET_PORTFOLIO, address(evil));
        vm.stopPrank();

        evil.setAttackEnabled(true);
        vm.startPrank(borrower1);
        evil.approve(address(collateralVault), 100e18);
        vm.expectRevert(); // ReentrancyGuardReentrantCall
        positionManager.depositCollateral(MARKET_PORTFOLIO, address(evil), 10e18);
        vm.stopPrank();

        assertEq(collateralVault.rawCollateralOf(MARKET_PORTFOLIO, borrower1, address(evil)), 0);
    }
}
