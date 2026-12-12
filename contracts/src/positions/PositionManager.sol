// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {ICollateralVault} from "../interfaces/ICollateralVault.sol";
import {ILendingPool} from "../interfaces/ILendingPool.sol";
import {IMarketRegistry} from "../interfaces/IMarketRegistry.sol";
import {IOracleAdapter} from "../interfaces/IOracleAdapter.sol";
import {IPositionManager} from "../interfaces/IPositionManager.sol";
import {MergedMath} from "../libraries/MergedMath.sol";

/// @title PositionManager
/// @notice Orchestrates isolated and unified-portfolio positions, enforcing onchain LTV,
///         concentration caps, oracle fail-safe policies, and health factors.
contract PositionManager is IPositionManager, AccessControl, ReentrancyGuard {
    using MergedMath for uint256;

    bytes32 public constant LIQUIDATION_ENGINE_ROLE = keccak256("LIQUIDATION_ENGINE_ROLE");

    IMarketRegistry public immutable marketRegistry;
    IOracleAdapter public immutable oracleAdapter;
    ICollateralVault public immutable collateralVault;

    // (marketId => user => scaledDebt)
    mapping(bytes32 => mapping(address => uint256)) private _scaledDebt;

    error ZeroAddress();
    error ZeroAmount();
    error MarketNotActive();
    error AssetNotSupported();
    error AssetIsPaused();
    error BorrowingPaused();
    error WithdrawalsPaused();
    error InvalidOracle();
    error InsufficientCollateral();
    error ExceedsBorrowPower();
    error PositionUnhealthy();
    error NoDebtToRepay();

    constructor(address _marketRegistry, address _oracleAdapter, address _collateralVault, address governance) {
        if (
            _marketRegistry == address(0) || _oracleAdapter == address(0) || _collateralVault == address(0)
                || governance == address(0)
        ) {
            revert ZeroAddress();
        }
        marketRegistry = IMarketRegistry(_marketRegistry);
        oracleAdapter = IOracleAdapter(_oracleAdapter);
        collateralVault = ICollateralVault(_collateralVault);

        _grantRole(DEFAULT_ADMIN_ROLE, governance);
    }

    /// @inheritdoc IPositionManager
    function scaledDebtOf(bytes32 marketId, address user) external view override returns (uint256) {
        return _scaledDebt[marketId][user];
    }

    /// @inheritdoc IPositionManager
    function getUserDebt(bytes32 marketId, address user) public view override returns (uint256) {
        uint256 scaled = _scaledDebt[marketId][user];
        if (scaled == 0) return 0;
        IMarketRegistry.MarketConfig memory m = marketRegistry.getMarketConfig(marketId);
        if (!m.active) return 0;
        uint256 indexRay = ILendingPool(m.pool).previewBorrowIndexRay();
        return scaled.rayMulUp(indexRay);
    }

    /// @inheritdoc IPositionManager
    function getPositionSummary(bytes32 marketId, address user)
        public
        view
        override
        returns (PositionSummary memory summary)
    {
        IMarketRegistry.MarketConfig memory m = marketRegistry.getMarketConfig(marketId);
        if (!m.active) return summary;

        ILendingPool pool = ILendingPool(m.pool);
        uint8 debtDecimals = IERC20Metadata(pool.asset()).decimals();
        uint256 debtAssets = getUserDebt(marketId, user);
        uint256 debtUsdWad = MergedMath.toWad(debtAssets, debtDecimals);

        (uint256 colUsd, uint256 borrowPow, uint256 liqPow, bool oracleValid,) =
            _evaluateCollateral(m, user, address(0), 0);

        uint256 hf = debtUsdWad == 0 ? type(uint256).max : liqPow.wadDivDown(debtUsdWad);

        uint256 maxBorrowAssets = 0;
        if (oracleValid && !m.borrowPaused && borrowPow > debtUsdWad) {
            uint256 headroomUsd = borrowPow - debtUsdWad;
            uint256 headroomAssets = MergedMath.fromWadDown(headroomUsd, debtDecimals);
            uint256 poolAvail = pool.availableLiquidity();
            uint256 previewBorrows = pool.previewTotalBorrows();
            uint256 capRem = m.borrowCap > previewBorrows ? m.borrowCap - previewBorrows : 0;

            maxBorrowAssets = headroomAssets;
            if (poolAvail < maxBorrowAssets) maxBorrowAssets = poolAvail;
            if (capRem < maxBorrowAssets) maxBorrowAssets = capRem;
        }

        summary = PositionSummary({
            collateralValueUsdWad: colUsd,
            borrowPowerUsdWad: borrowPow,
            liquidationPowerUsdWad: liqPow,
            debtAssets: debtAssets,
            debtValueUsdWad: debtUsdWad,
            healthFactorWad: hf,
            maxBorrowAssets: maxBorrowAssets,
            oracleValid: oracleValid
        });
    }

    /// @inheritdoc IPositionManager
    function getHealthFactor(bytes32 marketId, address user)
        external
        view
        override
        returns (uint256 healthFactorWad, bool oracleValid)
    {
        PositionSummary memory s = getPositionSummary(marketId, user);
        return (s.healthFactorWad, s.oracleValid);
    }

    /// @inheritdoc IPositionManager
    /// @dev Remains available during oracle outage or borrow pause so borrowers can top up health.
    function depositCollateral(bytes32 marketId, address token, uint256 rawAmount) external override nonReentrant {
        if (rawAmount == 0) revert ZeroAmount();
        IMarketRegistry.MarketConfig memory m = marketRegistry.getMarketConfig(marketId);
        if (!m.active) revert MarketNotActive();
        if (!marketRegistry.isAssetSupportedInMarket(marketId, token)) revert AssetNotSupported();

        collateralVault.depositCollateral(marketId, msg.sender, token, rawAmount);
        emit PositionCollateralDeposited(marketId, msg.sender, token, rawAmount);
    }

    /// @inheritdoc IPositionManager
    function borrow(bytes32 marketId, uint256 assets) external override nonReentrant {
        if (assets == 0) revert ZeroAmount();
        IMarketRegistry.MarketConfig memory m = marketRegistry.getMarketConfig(marketId);
        if (!m.active) revert MarketNotActive();
        if (m.borrowPaused) revert BorrowingPaused();

        ILendingPool pool = ILendingPool(m.pool);
        // Accrue interest before evaluating borrowing power (Invariant #20)
        uint256 borrowIndex = pool.accrueInterest();

        (, uint256 borrowPow, uint256 liqPow, bool oracleValid, bool anyHeldAssetPaused) =
            _evaluateCollateral(m, msg.sender, address(0), 0);

        if (!oracleValid) revert InvalidOracle();
        if (anyHeldAssetPaused) revert AssetIsPaused();

        uint8 debtDecimals = IERC20Metadata(pool.asset()).decimals();
        uint256 existingDebt = _scaledDebt[marketId][msg.sender].rayMulUp(borrowIndex);
        uint256 projectedDebt = existingDebt + assets;
        uint256 projectedDebtUsd = MergedMath.toWad(projectedDebt, debtDecimals);

        if (projectedDebtUsd > borrowPow) revert ExceedsBorrowPower();
        if (liqPow.wadDivDown(projectedDebtUsd) <= MergedMath.WAD) revert PositionUnhealthy();

        uint256 scaledAdded = pool.executeBorrow(msg.sender, assets);
        _scaledDebt[marketId][msg.sender] += scaledAdded;

        uint256 finalDebt = _scaledDebt[marketId][msg.sender].rayMulUp(borrowIndex);
        emit PositionBorrowed(marketId, msg.sender, assets, finalDebt);
    }

    /// @inheritdoc IPositionManager
    /// @dev Always enabled even when borrowPaused or oracle is stale.
    function repay(bytes32 marketId, uint256 assets) external override nonReentrant returns (uint256 actualRepaid) {
        return _repay(marketId, msg.sender, msg.sender, assets);
    }

    /// @inheritdoc IPositionManager
    function repayOnBehalf(bytes32 marketId, address borrower, uint256 assets)
        external
        override
        nonReentrant
        returns (uint256 actualRepaid)
    {
        if (borrower == address(0)) revert ZeroAddress();
        return _repay(marketId, msg.sender, borrower, assets);
    }

    /// @inheritdoc IPositionManager
    /// @dev Settles exact accrued debt at execution time and zeros residual scaled debt (no dust).
    function repayMax(bytes32 marketId) external override nonReentrant returns (uint256 actualRepaid) {
        return _repay(marketId, msg.sender, msg.sender, type(uint256).max);
    }

    /// @inheritdoc IPositionManager
    function withdrawCollateral(bytes32 marketId, address token, uint256 rawAmount) external override nonReentrant {
        if (rawAmount == 0) revert ZeroAmount();
        IMarketRegistry.MarketConfig memory m = marketRegistry.getMarketConfig(marketId);
        if (!m.active) revert MarketNotActive();
        if (m.withdrawPaused) revert WithdrawalsPaused();

        uint256 currentRaw = collateralVault.rawCollateralOf(marketId, msg.sender, token);
        if (currentRaw < rawAmount) revert InsufficientCollateral();

        ILendingPool pool = ILendingPool(m.pool);
        uint256 borrowIndex = pool.accrueInterest();

        uint256 scaledDebt = _scaledDebt[marketId][msg.sender];
        if (scaledDebt > 0) {
            // Simulate entire position/portfolio AFTER withdrawing `rawAmount` of `token`
            (, uint256 postBorrowPow, uint256 postLiqPow, bool oracleValid,) =
                _evaluateCollateral(m, msg.sender, token, rawAmount);

            // Fail-safe policy: disallow risk-increasing collateral withdrawals while oracle is invalid
            if (!oracleValid) revert InvalidOracle();

            uint8 debtDecimals = IERC20Metadata(pool.asset()).decimals();
            uint256 debtAssets = scaledDebt.rayMulUp(borrowIndex);
            uint256 debtUsd = MergedMath.toWad(debtAssets, debtDecimals);

            // Require post-withdrawal position to stay within Max LTV and strictly above HF 1.0
            if (debtUsd > postBorrowPow) revert ExceedsBorrowPower();
            if (postLiqPow.wadDivDown(debtUsd) <= MergedMath.WAD) revert PositionUnhealthy();
        }

        collateralVault.withdrawCollateral(marketId, msg.sender, token, msg.sender, rawAmount);
        emit PositionCollateralWithdrawn(marketId, msg.sender, token, rawAmount);
    }

    /// @inheritdoc IPositionManager
    /// @dev Atomic repayment + collateral seizure invoked exclusively by LiquidationEngine.
    function executeLiquidation(
        bytes32 marketId,
        address borrower,
        address collateralToken,
        address liquidator,
        uint256 repayAmount,
        uint256 seizeRawAmount
    ) external override nonReentrant onlyRole(LIQUIDATION_ENGINE_ROLE) returns (uint256 actualRepaid) {
        IMarketRegistry.MarketConfig memory m = marketRegistry.getMarketConfig(marketId);
        if (!m.active) revert MarketNotActive();

        ILendingPool pool = ILendingPool(m.pool);
        uint256 borrowerScaled = _scaledDebt[marketId][borrower];
        if (borrowerScaled == 0) revert NoDebtToRepay();

        uint256 scaledBurned;
        (actualRepaid, scaledBurned) = pool.executeRepay(liquidator, borrower, repayAmount, borrowerScaled);
        _scaledDebt[marketId][borrower] = borrowerScaled - scaledBurned;

        collateralVault.seizeCollateral(marketId, borrower, collateralToken, liquidator, seizeRawAmount);

        emit PositionLiquidated(marketId, borrower, liquidator, collateralToken, actualRepaid, seizeRawAmount);
    }

    function _repay(bytes32 marketId, address payer, address borrower, uint256 assets)
        internal
        returns (uint256 actualRepaid)
    {
        if (assets == 0) revert ZeroAmount();
        IMarketRegistry.MarketConfig memory m = marketRegistry.getMarketConfig(marketId);
        if (!m.active) revert MarketNotActive();

        ILendingPool pool = ILendingPool(m.pool);
        uint256 borrowIndex = pool.accrueInterest();

        uint256 borrowerScaled = _scaledDebt[marketId][borrower];
        if (borrowerScaled == 0) revert NoDebtToRepay();

        uint256 scaledBurned;
        (actualRepaid, scaledBurned) = pool.executeRepay(payer, borrower, assets, borrowerScaled);
        _scaledDebt[marketId][borrower] = borrowerScaled - scaledBurned;

        uint256 remainingDebt = _scaledDebt[marketId][borrower].rayMulUp(borrowIndex);
        emit PositionRepaid(marketId, payer, borrower, actualRepaid, remainingDebt);
    }

    /// @dev Evaluates collateral across either an isolated market or a multi-asset unified portfolio.
    ///      Applies volatility haircuts and portfolio per-asset concentration caps conservatively.
    function _evaluateCollateral(
        IMarketRegistry.MarketConfig memory m,
        address user,
        address withdrawToken,
        uint256 withdrawRawAmount
    )
        internal
        view
        returns (
            uint256 totalCollateralUsdWad,
            uint256 borrowPowerUsdWad,
            uint256 liquidationPowerUsdWad,
            bool oracleValid,
            bool anyHeldAssetPaused
        )
    {
        oracleValid = true;

        if (m.marketType == IMarketRegistry.MarketType.ISOLATED) {
            address token = m.isolatedCollateral;
            uint256 raw = collateralVault.rawCollateralOf(m.marketId, user, token);
            if (token == withdrawToken) {
                raw = raw > withdrawRawAmount ? raw - withdrawRawAmount : 0;
            }
            if (raw == 0) {
                return (0, 0, 0, true, false);
            }

            IMarketRegistry.AssetRiskConfig memory cfg = marketRegistry.getAssetConfig(token);
            if (cfg.paused) anyHeldAssetPaused = true;

            (uint256 valUsd, bool valid,) = oracleAdapter.getCollateralValueUsd(token, raw);
            if (!valid) {
                return (0, 0, 0, false, anyHeldAssetPaused);
            }

            uint256 effectiveVal = valUsd.bpsMulDown(MergedMath.BPS - cfg.volatilityHaircutBps);
            totalCollateralUsdWad = effectiveVal;
            borrowPowerUsdWad = effectiveVal.bpsMulDown(cfg.collateralFactorBps);
            liquidationPowerUsdWad = effectiveVal.bpsMulDown(cfg.liquidationThresholdBps);
            return (totalCollateralUsdWad, borrowPowerUsdWad, liquidationPowerUsdWad, true, anyHeldAssetPaused);
        }

        // PORTFOLIO market: two-pass evaluation with concentration cap enforcement
        address[] memory assets = marketRegistry.getPortfolioAssets(m.marketId);
        uint256 len = assets.length;
        uint256[] memory effectiveVals = new uint256[](len);
        IMarketRegistry.AssetRiskConfig[] memory cfgs = new IMarketRegistry.AssetRiskConfig[](len);

        for (uint256 i = 0; i < len; ++i) {
            address token = assets[i];
            uint256 raw = collateralVault.rawCollateralOf(m.marketId, user, token);
            if (token == withdrawToken) {
                raw = raw > withdrawRawAmount ? raw - withdrawRawAmount : 0;
            }
            if (raw == 0) continue;

            IMarketRegistry.AssetRiskConfig memory cfg = marketRegistry.getAssetConfig(token);
            cfgs[i] = cfg;
            if (cfg.paused) anyHeldAssetPaused = true;

            (uint256 valUsd, bool valid,) = oracleAdapter.getCollateralValueUsd(token, raw);
            if (!valid) {
                // Fail-safe policy: if ANY held asset has an invalid oracle, fail-closed on risk checks
                oracleValid = false;
                continue;
            }

            uint256 effectiveVal = valUsd.bpsMulDown(MergedMath.BPS - cfg.volatilityHaircutBps);
            effectiveVals[i] = effectiveVal;
            totalCollateralUsdWad += effectiveVal;
        }

        if (!oracleValid) {
            return (0, 0, 0, false, anyHeldAssetPaused);
        }

        for (uint256 i = 0; i < len; ++i) {
            uint256 ev = effectiveVals[i];
            if (ev == 0) continue;

            IMarketRegistry.AssetRiskConfig memory cfg = cfgs[i];
            uint256 maxEligibleVal = totalCollateralUsdWad.bpsMulDown(cfg.concentrationCapBps);
            uint256 cappedVal = ev < maxEligibleVal ? ev : maxEligibleVal;

            borrowPowerUsdWad += cappedVal.bpsMulDown(cfg.collateralFactorBps);
            liquidationPowerUsdWad += ev.bpsMulDown(cfg.liquidationThresholdBps);
        }
    }
}
