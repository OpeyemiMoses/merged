// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title IMarketRegistry
/// @notice Strict contract-address allowlist and market risk registry for Isolated and Portfolio markets.
interface IMarketRegistry {
    enum MarketType {
        ISOLATED,
        PORTFOLIO
    }

    struct AssetRiskConfig {
        address token;
        bool allowlisted;
        bool isB20;
        bool paused;
        uint8 decimals;
        uint16 collateralFactorBps; // Max LTV (e.g., 5500 = 55%)
        uint16 liquidationThresholdBps; // Strictly > collateralFactorBps (e.g., 7000 = 70%)
        uint16 liquidationBonusBps; // Liquidator incentive (e.g., 500 = 5%)
        uint16 concentrationCapBps; // Max portfolio weight eligible for borrowing (10000 for isolated)
        uint16 volatilityHaircutBps; // Optional conservative valuation haircut (0..5000)
        string issuerIdentity; // Verified issuer/provenance label (never ticker alone)
    }

    struct MarketConfig {
        bytes32 marketId;
        MarketType marketType;
        address pool;
        address supplyVault;
        address isolatedCollateral; // Non-zero for ISOLATED, address(0) for PORTFOLIO
        uint256 supplyCap;
        uint256 borrowCap;
        uint16 closeFactorBps;
        bool borrowPaused;
        bool withdrawPaused;
        bool active;
    }

    event AssetAllowlisted(
        address indexed token,
        bool isB20,
        uint16 collateralFactorBps,
        uint16 liquidationThresholdBps,
        uint16 liquidationBonusBps,
        uint16 concentrationCapBps,
        uint16 volatilityHaircutBps,
        string issuerIdentity
    );
    event AssetUpdated(
        address indexed token,
        uint16 collateralFactorBps,
        uint16 liquidationThresholdBps,
        uint16 liquidationBonusBps,
        uint16 concentrationCapBps,
        uint16 volatilityHaircutBps
    );
    event AssetPaused(address indexed token, bool paused);

    event MarketCreated(
        bytes32 indexed marketId,
        MarketType marketType,
        address indexed pool,
        address indexed supplyVault,
        address isolatedCollateral,
        uint256 supplyCap,
        uint256 borrowCap
    );
    event MarketUpdated(
        bytes32 indexed marketId,
        uint256 supplyCap,
        uint256 borrowCap,
        uint16 closeFactorBps
    );
    event MarketPaused(bytes32 indexed marketId, bool borrowPaused, bool withdrawPaused);
    event PortfolioAssetAdded(bytes32 indexed marketId, address indexed token);
    event PortfolioAssetRemoved(bytes32 indexed marketId, address indexed token);

    function getAssetConfig(address token) external view returns (AssetRiskConfig memory);
    function getMarketConfig(bytes32 marketId) external view returns (MarketConfig memory);
    function getPortfolioAssets(bytes32 marketId) external view returns (address[] memory);
    function getAllMarketIds() external view returns (bytes32[] memory);
    function isAssetSupportedInMarket(bytes32 marketId, address token) external view returns (bool);
}
