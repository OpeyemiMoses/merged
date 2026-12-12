// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {IMarketRegistry} from "../interfaces/IMarketRegistry.sol";
import {MergedMath} from "../libraries/MergedMath.sol";

/// @title MarketRegistry
/// @notice Strict contract-address allowlist and risk parameter registry for isolated and portfolio markets.
/// @dev Collateral assets are identified strictly by verified contract address, never ticker/symbol alone.
contract MarketRegistry is IMarketRegistry, AccessControl {
    bytes32 public constant MARKET_ADMIN_ROLE = keccak256("MARKET_ADMIN_ROLE");
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");
    bytes32 public constant GOVERNANCE_ROLE = keccak256("GOVERNANCE_ROLE");

    uint16 public constant MAX_LIQUIDATION_BONUS_BPS = 2_000; // 20% max incentive bound
    uint16 public constant MAX_VOLATILITY_HAIRCUT_BPS = 5_000; // 50% max haircut bound

    mapping(address => AssetRiskConfig) private _assets;
    mapping(bytes32 => MarketConfig) private _markets;
    bytes32[] private _marketIds;

    mapping(bytes32 => address[]) private _portfolioAssets;
    mapping(bytes32 => mapping(address => bool)) private _isPortfolioAsset;

    error ZeroAddress();
    error InvalidRiskParams();
    error InvalidCaps();
    error AssetNotAllowlisted();
    error MarketAlreadyExists();
    error MarketNotFound();
    error WrongMarketType();
    error AssetAlreadyInPortfolio();
    error AssetNotInPortfolio();

    constructor(address marketAdmin, address pauser, address governance) {
        if (marketAdmin == address(0) || pauser == address(0) || governance == address(0)) {
            revert ZeroAddress();
        }
        _grantRole(DEFAULT_ADMIN_ROLE, governance);
        _grantRole(GOVERNANCE_ROLE, governance);
        _grantRole(MARKET_ADMIN_ROLE, marketAdmin);
        _grantRole(PAUSER_ROLE, pauser);
    }

    function allowlistAsset(
        address token,
        bool isB20,
        uint16 collateralFactorBps,
        uint16 liquidationThresholdBps,
        uint16 liquidationBonusBps,
        uint16 concentrationCapBps,
        uint16 volatilityHaircutBps,
        string calldata issuerIdentity
    ) external onlyRole(MARKET_ADMIN_ROLE) {
        if (token == address(0)) revert ZeroAddress();
        _validateAssetParams(
            collateralFactorBps,
            liquidationThresholdBps,
            liquidationBonusBps,
            concentrationCapBps,
            volatilityHaircutBps
        );

        uint8 dec = IERC20Metadata(token).decimals();

        _assets[token] = AssetRiskConfig({
            token: token,
            allowlisted: true,
            isB20: isB20,
            paused: false,
            decimals: dec,
            collateralFactorBps: collateralFactorBps,
            liquidationThresholdBps: liquidationThresholdBps,
            liquidationBonusBps: liquidationBonusBps,
            concentrationCapBps: concentrationCapBps,
            volatilityHaircutBps: volatilityHaircutBps,
            issuerIdentity: issuerIdentity
        });

        emit AssetAllowlisted(
            token,
            isB20,
            collateralFactorBps,
            liquidationThresholdBps,
            liquidationBonusBps,
            concentrationCapBps,
            volatilityHaircutBps,
            issuerIdentity
        );
    }

    function updateAssetParams(
        address token,
        uint16 collateralFactorBps,
        uint16 liquidationThresholdBps,
        uint16 liquidationBonusBps,
        uint16 concentrationCapBps,
        uint16 volatilityHaircutBps
    ) external onlyRole(MARKET_ADMIN_ROLE) {
        if (!_assets[token].allowlisted) revert AssetNotAllowlisted();
        _validateAssetParams(
            collateralFactorBps,
            liquidationThresholdBps,
            liquidationBonusBps,
            concentrationCapBps,
            volatilityHaircutBps
        );

        AssetRiskConfig storage cfg = _assets[token];
        cfg.collateralFactorBps = collateralFactorBps;
        cfg.liquidationThresholdBps = liquidationThresholdBps;
        cfg.liquidationBonusBps = liquidationBonusBps;
        cfg.concentrationCapBps = concentrationCapBps;
        cfg.volatilityHaircutBps = volatilityHaircutBps;

        emit AssetUpdated(
            token,
            collateralFactorBps,
            liquidationThresholdBps,
            liquidationBonusBps,
            concentrationCapBps,
            volatilityHaircutBps
        );
    }

    function setAssetPaused(address token, bool paused) external onlyRole(PAUSER_ROLE) {
        if (!_assets[token].allowlisted) revert AssetNotAllowlisted();
        _assets[token].paused = paused;
        emit AssetPaused(token, paused);
    }

    function registerMarket(
        bytes32 marketId,
        MarketType marketType,
        address pool,
        address supplyVault,
        address isolatedCollateral,
        uint256 supplyCap,
        uint256 borrowCap,
        uint16 closeFactorBps
    ) external onlyRole(MARKET_ADMIN_ROLE) {
        if (_markets[marketId].active) revert MarketAlreadyExists();
        if (pool == address(0) || supplyVault == address(0)) revert ZeroAddress();
        if (supplyCap == 0 || borrowCap == 0 || borrowCap > supplyCap) revert InvalidCaps();
        if (closeFactorBps == 0 || closeFactorBps > MergedMath.BPS) revert InvalidRiskParams();

        if (marketType == MarketType.ISOLATED) {
            if (isolatedCollateral == address(0) || !_assets[isolatedCollateral].allowlisted) {
                revert AssetNotAllowlisted();
            }
        } else {
            if (isolatedCollateral != address(0)) revert WrongMarketType();
        }

        _markets[marketId] = MarketConfig({
            marketId: marketId,
            marketType: marketType,
            pool: pool,
            supplyVault: supplyVault,
            isolatedCollateral: isolatedCollateral,
            supplyCap: supplyCap,
            borrowCap: borrowCap,
            closeFactorBps: closeFactorBps,
            borrowPaused: false,
            withdrawPaused: false,
            active: true
        });
        _marketIds.push(marketId);

        emit MarketCreated(marketId, marketType, pool, supplyVault, isolatedCollateral, supplyCap, borrowCap);
    }

    function updateMarket(bytes32 marketId, uint256 supplyCap, uint256 borrowCap, uint16 closeFactorBps)
        external
        onlyRole(MARKET_ADMIN_ROLE)
    {
        MarketConfig storage m = _markets[marketId];
        if (!m.active) revert MarketNotFound();
        if (supplyCap == 0 || borrowCap == 0 || borrowCap > supplyCap) revert InvalidCaps();
        if (closeFactorBps == 0 || closeFactorBps > MergedMath.BPS) revert InvalidRiskParams();

        m.supplyCap = supplyCap;
        m.borrowCap = borrowCap;
        m.closeFactorBps = closeFactorBps;

        emit MarketUpdated(marketId, supplyCap, borrowCap, closeFactorBps);
    }

    function setMarketPaused(bytes32 marketId, bool borrowPaused, bool withdrawPaused) external onlyRole(PAUSER_ROLE) {
        MarketConfig storage m = _markets[marketId];
        if (!m.active) revert MarketNotFound();
        m.borrowPaused = borrowPaused;
        m.withdrawPaused = withdrawPaused;
        emit MarketPaused(marketId, borrowPaused, withdrawPaused);
    }

    function addPortfolioAsset(bytes32 marketId, address token) external onlyRole(MARKET_ADMIN_ROLE) {
        MarketConfig storage m = _markets[marketId];
        if (!m.active) revert MarketNotFound();
        if (m.marketType != MarketType.PORTFOLIO) revert WrongMarketType();
        if (!_assets[token].allowlisted) revert AssetNotAllowlisted();
        if (_isPortfolioAsset[marketId][token]) revert AssetAlreadyInPortfolio();

        _isPortfolioAsset[marketId][token] = true;
        _portfolioAssets[marketId].push(token);

        emit PortfolioAssetAdded(marketId, token);
    }

    function removePortfolioAsset(bytes32 marketId, address token) external onlyRole(MARKET_ADMIN_ROLE) {
        MarketConfig storage m = _markets[marketId];
        if (!m.active) revert MarketNotFound();
        if (m.marketType != MarketType.PORTFOLIO) revert WrongMarketType();
        if (!_isPortfolioAsset[marketId][token]) revert AssetNotInPortfolio();

        _isPortfolioAsset[marketId][token] = false;
        address[] storage list = _portfolioAssets[marketId];
        uint256 len = list.length;
        for (uint256 i = 0; i < len; ++i) {
            if (list[i] == token) {
                list[i] = list[len - 1];
                list.pop();
                break;
            }
        }

        emit PortfolioAssetRemoved(marketId, token);
    }

    /// @inheritdoc IMarketRegistry
    function getAssetConfig(address token) external view override returns (AssetRiskConfig memory) {
        return _assets[token];
    }

    /// @inheritdoc IMarketRegistry
    function getMarketConfig(bytes32 marketId) external view override returns (MarketConfig memory) {
        return _markets[marketId];
    }

    /// @inheritdoc IMarketRegistry
    function getPortfolioAssets(bytes32 marketId) external view override returns (address[] memory) {
        return _portfolioAssets[marketId];
    }

    /// @inheritdoc IMarketRegistry
    function getAllMarketIds() external view override returns (bytes32[] memory) {
        return _marketIds;
    }

    /// @inheritdoc IMarketRegistry
    function isAssetSupportedInMarket(bytes32 marketId, address token) external view override returns (bool) {
        MarketConfig memory m = _markets[marketId];
        if (!m.active || !_assets[token].allowlisted) return false;
        if (m.marketType == MarketType.ISOLATED) {
            return m.isolatedCollateral == token;
        }
        return _isPortfolioAsset[marketId][token];
    }

    function _validateAssetParams(
        uint16 collateralFactorBps,
        uint16 liquidationThresholdBps,
        uint16 liquidationBonusBps,
        uint16 concentrationCapBps,
        uint16 volatilityHaircutBps
    ) internal pure {
        // Strict buffer: Max LTV must be strictly below liquidation threshold
        if (collateralFactorBps == 0 || collateralFactorBps >= liquidationThresholdBps) {
            revert InvalidRiskParams();
        }
        if (liquidationThresholdBps >= MergedMath.BPS) {
            revert InvalidRiskParams();
        }
        if (liquidationBonusBps > MAX_LIQUIDATION_BONUS_BPS) {
            revert InvalidRiskParams();
        }
        if (uint256(liquidationThresholdBps) + uint256(liquidationBonusBps) > MergedMath.BPS) {
            revert InvalidRiskParams();
        }
        if (concentrationCapBps == 0 || concentrationCapBps > MergedMath.BPS) {
            revert InvalidRiskParams();
        }
        if (volatilityHaircutBps > MAX_VOLATILITY_HAIRCUT_BPS) {
            revert InvalidRiskParams();
        }
    }
}
