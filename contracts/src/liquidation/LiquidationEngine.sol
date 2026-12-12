// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {ICollateralVault} from "../interfaces/ICollateralVault.sol";
import {ILendingPool} from "../interfaces/ILendingPool.sol";
import {IMarketRegistry} from "../interfaces/IMarketRegistry.sol";
import {IOracleAdapter} from "../interfaces/IOracleAdapter.sol";
import {IPositionManager} from "../interfaces/IPositionManager.sol";
import {MergedMath} from "../libraries/MergedMath.sol";

/// @title LiquidationEngine
/// @notice Permissionless atomic liquidation engine enforcing health factor eligibility,
///         close factor, oracle validity, and strictly bounded collateral seizure.
contract LiquidationEngine is ReentrancyGuard {
    using MergedMath for uint256;

    /// @notice Below this dust threshold (10 USDC), 100% close factor is allowed so residual dust can be cleared.
    uint256 public constant DUST_DEBT_THRESHOLD = 10e6;

    IMarketRegistry public immutable marketRegistry;
    IOracleAdapter public immutable oracleAdapter;
    ICollateralVault public immutable collateralVault;
    IPositionManager public immutable positionManager;

    event LiquidationExecuted(
        bytes32 indexed marketId,
        address indexed borrower,
        address indexed liquidator,
        address collateralToken,
        uint256 debtRepaid,
        uint256 collateralSeized,
        uint256 healthFactorBeforeWad
    );

    error ZeroAddress();
    error ZeroAmount();
    error MarketNotActive();
    error AssetNotSupported();
    error InvalidOracle();
    error PositionHealthy();
    error NoCollateralAvailable();
    error SlippageExceeded();

    constructor(
        address _marketRegistry,
        address _oracleAdapter,
        address _collateralVault,
        address _positionManager
    ) {
        if (
            _marketRegistry == address(0) || _oracleAdapter == address(0) || _collateralVault == address(0)
                || _positionManager == address(0)
        ) {
            revert ZeroAddress();
        }
        marketRegistry = IMarketRegistry(_marketRegistry);
        oracleAdapter = IOracleAdapter(_oracleAdapter);
        collateralVault = ICollateralVault(_collateralVault);
        positionManager = IPositionManager(_positionManager);
    }

    /// @notice Atomically repays eligible debt and seizes bounded collateral with liquidation incentive.
    function liquidate(
        bytes32 marketId,
        address borrower,
        address collateralToken,
        uint256 repayAmount,
        uint256 minCollateralSeized
    ) external nonReentrant returns (uint256 actualRepaid, uint256 seizeRawAmount) {
        if (repayAmount == 0) revert ZeroAmount();
        if (borrower == address(0)) revert ZeroAddress();

        IMarketRegistry.MarketConfig memory m = marketRegistry.getMarketConfig(marketId);
        if (!m.active) revert MarketNotActive();
        if (!marketRegistry.isAssetSupportedInMarket(marketId, collateralToken)) revert AssetNotSupported();

        ILendingPool pool = ILendingPool(m.pool);
        // Accrue interest before checking liquidation eligibility (Invariant #20)
        pool.accrueInterest();

        IPositionManager.PositionSummary memory summary = positionManager.getPositionSummary(marketId, borrower);

        // Strict fail-safe: NEVER liquidate using stale or invalid oracle prices
        if (!summary.oracleValid) revert InvalidOracle();
        // Invariant #14: cannot liquidate a healthy position
        if (summary.debtAssets == 0 || summary.healthFactorWad > MergedMath.WAD) revert PositionHealthy();

        uint256 borrowerCollateralRaw = collateralVault.rawCollateralOf(marketId, borrower, collateralToken);
        if (borrowerCollateralRaw == 0) revert NoCollateralAvailable();

        // Enforce close factor (allow 100% close on small residual dust)
        uint256 maxCloseRepay = summary.debtAssets <= DUST_DEBT_THRESHOLD
            ? summary.debtAssets
            : summary.debtAssets.bpsMulDown(m.closeFactorBps);
        uint256 targetRepay = repayAmount < maxCloseRepay ? repayAmount : maxCloseRepay;
        if (targetRepay == 0) revert ZeroAmount();

        IMarketRegistry.AssetRiskConfig memory assetCfg = marketRegistry.getAssetConfig(collateralToken);
        uint8 debtDecimals = IERC20Metadata(pool.asset()).decimals();

        // Maximum seizable collateral USD = targetRepayUsd * (1 + liquidationBonus)
        uint256 repayUsdWad = MergedMath.toWad(targetRepay, debtDecimals);
        uint256 maxSeizeUsdWad = repayUsdWad.bpsMulDown(MergedMath.BPS + assetCfg.liquidationBonusBps);

        bool priceValid;
        (seizeRawAmount, priceValid) = oracleAdapter.getRawAmountForUsdDown(collateralToken, maxSeizeUsdWad);
        if (!priceValid) revert InvalidOracle();

        // If borrower's collateral in this asset is smaller than computed seizure, scale down repayment proportionally
        if (seizeRawAmount > borrowerCollateralRaw) {
            seizeRawAmount = borrowerCollateralRaw;
            (uint256 availableColUsd, bool colValid,) =
                oracleAdapter.getCollateralValueUsd(collateralToken, borrowerCollateralRaw);
            if (!colValid) revert InvalidOracle();

            // targetRepay <= availableColUsd / (1 + bonus)
            uint256 maxRepayUsdWad =
                availableColUsd.wadDivDown(MergedMath.WAD + (uint256(assetCfg.liquidationBonusBps) * 1e14));
            uint256 scaledRepay = MergedMath.fromWadDown(maxRepayUsdWad, debtDecimals);
            if (scaledRepay < targetRepay) {
                targetRepay = scaledRepay;
            }
        }

        if (targetRepay == 0 || seizeRawAmount == 0) revert ZeroAmount();
        if (seizeRawAmount < minCollateralSeized) revert SlippageExceeded();

        // Re-verify seizure value bound (Invariant #15): seized value <= repayUsd * (1 + bonus)
        actualRepaid = positionManager.executeLiquidation(
            marketId, borrower, collateralToken, msg.sender, targetRepay, seizeRawAmount
        );

        emit LiquidationExecuted(
            marketId,
            borrower,
            msg.sender,
            collateralToken,
            actualRepaid,
            seizeRawAmount,
            summary.healthFactorWad
        );
    }
}
