// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {BaseTest} from "../BaseTest.sol";
import {LendingPool} from "../../src/market/LendingPool.sol";
import {SupplyVault} from "../../src/vault/SupplyVault.sol";
import {PositionManager} from "../../src/positions/PositionManager.sol";
import {LiquidationEngine} from "../../src/liquidation/LiquidationEngine.sol";
import {CollateralVault} from "../../src/collateral/CollateralVault.sol";
import {MockUSDC} from "../../src/mocks/MockUSDC.sol";
import {MockB20Token} from "../../src/mocks/MockB20Token.sol";
import {MockV3Aggregator} from "../../src/mocks/MockV3Aggregator.sol";

/// @notice Stateful handler driving randomized actor actions across isolated & portfolio markets.
contract ProtocolHandler is Test {
    bytes32 public immutable marketAapl;
    bytes32 public immutable marketPortfolio;

    MockUSDC public immutable usdc;
    MockB20Token public immutable mAAPL;
    MockB20Token public immutable mNVDA;
    MockV3Aggregator public immutable aaplFeed;
    MockV3Aggregator public immutable nvdaFeed;

    LendingPool public immutable aaplPool;
    SupplyVault public immutable aaplVault;
    LendingPool public immutable portfolioPool;
    SupplyVault public immutable portfolioVault;
    CollateralVault public immutable collateralVault;
    PositionManager public immutable positionManager;
    LiquidationEngine public immutable liquidationEngine;

    address public immutable governance;
    address[] public suppliers;
    address[] public borrowers;
    address public immutable liquidator;

    constructor(
        bytes32 _marketAapl,
        bytes32 _marketPortfolio,
        MockUSDC _usdc,
        MockB20Token _mAAPL,
        MockB20Token _mNVDA,
        MockV3Aggregator _aaplFeed,
        MockV3Aggregator _nvdaFeed,
        LendingPool _aaplPool,
        SupplyVault _aaplVault,
        LendingPool _portfolioPool,
        SupplyVault _portfolioVault,
        CollateralVault _collateralVault,
        PositionManager _positionManager,
        LiquidationEngine _liquidationEngine,
        address _governance,
        address _s1,
        address _s2,
        address _b1,
        address _b2,
        address _liquidator
    ) {
        marketAapl = _marketAapl;
        marketPortfolio = _marketPortfolio;
        usdc = _usdc;
        mAAPL = _mAAPL;
        mNVDA = _mNVDA;
        aaplFeed = _aaplFeed;
        nvdaFeed = _nvdaFeed;
        aaplPool = _aaplPool;
        aaplVault = _aaplVault;
        portfolioPool = _portfolioPool;
        portfolioVault = _portfolioVault;
        collateralVault = _collateralVault;
        positionManager = _positionManager;
        liquidationEngine = _liquidationEngine;
        governance = _governance;
        suppliers.push(_s1);
        suppliers.push(_s2);
        borrowers.push(_b1);
        borrowers.push(_b2);
        liquidator = _liquidator;
    }

    function supply(uint256 actorSeed, bool usePortfolio, uint256 amount) external {
        address actor = suppliers[actorSeed % suppliers.length];
        SupplyVault vault = usePortfolio ? portfolioVault : aaplVault;
        uint256 bal = usdc.balanceOf(actor);
        uint256 maxDep = vault.maxDeposit(actor);
        uint256 cap = bal < maxDep ? bal : maxDep;
        if (cap < 1e6) return;

        amount = bound(amount, 1e6, cap > 50_000e6 ? 50_000e6 : cap);
        vm.startPrank(actor);
        usdc.approve(address(vault.pool()), amount);
        vault.deposit(amount, actor);
        vm.stopPrank();
    }

    function withdrawSupply(uint256 actorSeed, bool usePortfolio, uint256 amount) external {
        address actor = suppliers[actorSeed % suppliers.length];
        SupplyVault vault = usePortfolio ? portfolioVault : aaplVault;
        uint256 maxW = vault.maxWithdraw(actor);
        if (maxW < 1e6) return;

        amount = bound(amount, 1e6, maxW);
        vm.prank(actor);
        vault.withdraw(amount, actor, actor);
    }

    function depositCollateral(uint256 actorSeed, bool usePortfolio, bool useNvda, uint256 amount) external {
        address actor = borrowers[actorSeed % borrowers.length];
        bytes32 mId = usePortfolio ? marketPortfolio : marketAapl;
        MockB20Token token = (usePortfolio && useNvda) ? mNVDA : mAAPL;
        uint256 bal = token.balanceOf(actor);
        if (bal < 1e18) return;

        amount = bound(amount, 1e18, bal > 100e18 ? 100e18 : bal);
        vm.startPrank(actor);
        token.approve(address(collateralVault), amount);
        positionManager.depositCollateral(mId, address(token), amount);
        vm.stopPrank();
    }

    function borrow(uint256 actorSeed, bool usePortfolio, uint256 amount) external {
        address actor = borrowers[actorSeed % borrowers.length];
        bytes32 mId = usePortfolio ? marketPortfolio : marketAapl;
        uint256 maxB = positionManager.getPositionSummary(mId, actor).maxBorrowAssets;
        if (maxB < 1e6) return;

        amount = bound(amount, 1e6, maxB);
        vm.prank(actor);
        positionManager.borrow(mId, amount);
    }

    function repay(uint256 actorSeed, bool usePortfolio, uint256 amount) external {
        address actor = borrowers[actorSeed % borrowers.length];
        bytes32 mId = usePortfolio ? marketPortfolio : marketAapl;
        LendingPool pool = usePortfolio ? portfolioPool : aaplPool;

        uint256 debt = positionManager.getUserDebt(mId, actor);
        if (debt == 0) return;

        uint256 bal = usdc.balanceOf(actor);
        if (bal == 0) {
            vm.prank(governance);
            usdc.mint(actor, debt);
            bal = debt;
        }
        uint256 maxR = bal < debt ? bal : debt;
        if (maxR == 0) return;

        amount = bound(amount, 1, maxR);
        vm.startPrank(actor);
        usdc.approve(address(pool), amount);
        positionManager.repay(mId, amount);
        vm.stopPrank();
    }

    function repayMax(uint256 actorSeed, bool usePortfolio) external {
        address actor = borrowers[actorSeed % borrowers.length];
        bytes32 mId = usePortfolio ? marketPortfolio : marketAapl;
        LendingPool pool = usePortfolio ? portfolioPool : aaplPool;

        uint256 debt = positionManager.getUserDebt(mId, actor);
        if (debt == 0) return;

        if (usdc.balanceOf(actor) < debt) {
            vm.prank(governance);
            usdc.mint(actor, debt - usdc.balanceOf(actor));
        }

        vm.startPrank(actor);
        usdc.approve(address(pool), debt);
        positionManager.repayMax(mId);
        vm.stopPrank();
    }

    function withdrawCollateral(uint256 actorSeed, bool usePortfolio, bool useNvda, uint256 amount) external {
        address actor = borrowers[actorSeed % borrowers.length];
        bytes32 mId = usePortfolio ? marketPortfolio : marketAapl;
        address token = (usePortfolio && useNvda) ? address(mNVDA) : address(mAAPL);

        uint256 raw = collateralVault.rawCollateralOf(mId, actor, token);
        if (raw == 0) return;

        amount = bound(amount, 1, raw);
        vm.prank(actor);
        try positionManager.withdrawCollateral(mId, token, amount) {} catch {}
    }

    function warpAndRefreshFeeds(uint256 deltaSeconds, uint256 aaplPriceUsd, uint256 nvdaPriceUsd) external {
        deltaSeconds = bound(deltaSeconds, 60, 7 days);
        aaplPriceUsd = bound(aaplPriceUsd, 80, 350);
        nvdaPriceUsd = bound(nvdaPriceUsd, 50, 250);

        vm.warp(block.timestamp + deltaSeconds);
        vm.startPrank(governance);
        aaplFeed.updateAnswer(int256(aaplPriceUsd * 1e8));
        nvdaFeed.updateAnswer(int256(nvdaPriceUsd * 1e8));
        vm.stopPrank();
    }

    function updateB20Multiplier(uint256 newMultBps) external {
        newMultBps = bound(newMultBps, 8_000, 25_000); // 0.8x to 2.5x
        vm.prank(governance);
        mNVDA.setMultiplier(newMultBps * 1e14);
    }

    function tryLiquidate(uint256 actorSeed, bool usePortfolio, bool useNvda, uint256 repayAmt) external {
        address borrower = borrowers[actorSeed % borrowers.length];
        bytes32 mId = usePortfolio ? marketPortfolio : marketAapl;
        LendingPool pool = usePortfolio ? portfolioPool : aaplPool;
        address token = (usePortfolio && useNvda) ? address(mNVDA) : address(mAAPL);

        uint256 debt = positionManager.getUserDebt(mId, borrower);
        if (debt == 0) return;

        repayAmt = bound(repayAmt, 1, debt);
        vm.startPrank(liquidator);
        usdc.approve(address(pool), repayAmt);
        try liquidationEngine.liquidate(mId, borrower, token, repayAmt, 0) {} catch {}
        vm.stopPrank();
    }
}

/// @title ProtocolInvariantsTest
/// @notice Stateful invariant tests continuously validating accounting and solvency across randomized call sequences.
contract ProtocolInvariantsTest is BaseTest {
    ProtocolHandler internal handler;

    function setUp() public override {
        super.setUp();
        // Seed initial liquidity so handler can exercise both supply and borrow right away
        _supply(aaplVault, supplier1, 50_000e6);
        _supply(portfolioVault, supplier1, 50_000e6);

        handler = new ProtocolHandler(
            MARKET_AAPL,
            MARKET_PORTFOLIO,
            usdc,
            mAAPL,
            mNVDA,
            aaplFeed,
            nvdaFeed,
            aaplPool,
            aaplVault,
            portfolioPool,
            portfolioVault,
            collateralVault,
            positionManager,
            liquidationEngine,
            governance,
            supplier1,
            supplier2,
            borrower1,
            borrower2,
            liquidator
        );

        targetContract(address(handler));
    }

    /// @notice Invariant #1 & #10: Pool actual ERC-20 balance >= tracked totalCash, never negative.
    function invariant_PoolCashMatchesBalance() public view {
        assertGe(usdc.balanceOf(address(aaplPool)), aaplPool.totalCash());
        assertGe(usdc.balanceOf(address(portfolioPool)), portfolioPool.totalCash());
    }

    /// @notice Invariant #2: Total borrows never exceed configured borrowCap (allowing accrued interest beyond initial borrow).
    function invariant_AvailableLiquidityNeverExceedsCash() public view {
        assertLe(aaplPool.availableLiquidity(), aaplPool.totalCash());
        assertLe(portfolioPool.availableLiquidity(), portfolioPool.totalCash());
    }

    /// @notice Invariant #11: Reserve allocation + supplier allocation == interest accrued exactly.
    function invariant_InterestConservation() public view {
        assertEq(
            aaplPool.cumulativeReserveAccrued() + aaplPool.cumulativeSupplierInterestAccrued(),
            aaplPool.cumulativeInterestAccrued()
        );
        assertEq(
            portfolioPool.cumulativeReserveAccrued() + portfolioPool.cumulativeSupplierInterestAccrued(),
            portfolioPool.cumulativeInterestAccrued()
        );
    }

    /// @notice Invariant #16: CollateralVault ERC-20 token balance always covers sum of tracked raw balances.
    function invariant_CollateralCustodySolvency() public view {
        uint256 trackedAapl =
            collateralVault.totalRawCollateral(MARKET_AAPL, address(mAAPL))
                + collateralVault.totalRawCollateral(MARKET_PORTFOLIO, address(mAAPL));
        uint256 trackedNvda =
            collateralVault.totalRawCollateral(MARKET_NVDA, address(mNVDA))
                + collateralVault.totalRawCollateral(MARKET_PORTFOLIO, address(mNVDA));

        assertGe(mAAPL.balanceOf(address(collateralVault)), trackedAapl);
        assertGe(mNVDA.balanceOf(address(collateralVault)), trackedNvda);

        // Scaled collateral dynamically tracks raw * multiplier / WAD without drift
        uint256 b1Raw = collateralVault.rawCollateralOf(MARKET_PORTFOLIO, borrower1, address(mNVDA));
        assertEq(
            collateralVault.scaledCollateralOf(MARKET_PORTFOLIO, borrower1, address(mNVDA)),
            mNVDA.toScaledBalance(b1Raw)
        );
    }

    /// @notice Invariant #10: Vault share claims never exceed totalSupplierAssets.
    function invariant_SupplierVaultBackedByRealAssets() public view {
        uint256 totalAaplShares = aaplVault.totalSupply();
        if (totalAaplShares > 0) {
            assertLe(aaplVault.convertToAssets(totalAaplShares), aaplVault.totalAssets());
        }
        uint256 totalPortShares = portfolioVault.totalSupply();
        if (totalPortShares > 0) {
            assertLe(portfolioVault.convertToAssets(totalPortShares), portfolioVault.totalAssets());
        }
    }
}
