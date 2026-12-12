// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title IPositionManager
/// @notice Manages borrower positions, collateral accounting, debt, and risk/health checks.
interface IPositionManager {
    struct PositionSummary {
        uint256 collateralValueUsdWad;
        uint256 borrowPowerUsdWad;
        uint256 liquidationPowerUsdWad;
        uint256 debtAssets;
        uint256 debtValueUsdWad;
        uint256 healthFactorWad; // type(uint256).max when debt == 0
        uint256 maxBorrowAssets;
        bool oracleValid;
    }

    event PositionCollateralDeposited(bytes32 indexed marketId, address indexed user, address indexed token, uint256 rawAmount);
    event PositionCollateralWithdrawn(bytes32 indexed marketId, address indexed user, address indexed token, uint256 rawAmount);
    event PositionBorrowed(bytes32 indexed marketId, address indexed user, uint256 assets, uint256 newDebtAssets);
    event PositionRepaid(bytes32 indexed marketId, address indexed payer, address indexed borrower, uint256 assets, uint256 remainingDebtAssets);
    event PositionLiquidated(
        bytes32 indexed marketId,
        address indexed borrower,
        address indexed liquidator,
        address collateralToken,
        uint256 debtRepaid,
        uint256 collateralSeized
    );

    function scaledDebtOf(bytes32 marketId, address user) external view returns (uint256);
    function getUserDebt(bytes32 marketId, address user) external view returns (uint256);
    function getPositionSummary(bytes32 marketId, address user) external view returns (PositionSummary memory);
    function getHealthFactor(bytes32 marketId, address user) external view returns (uint256 healthFactorWad, bool oracleValid);

    function depositCollateral(bytes32 marketId, address token, uint256 rawAmount) external;
    function withdrawCollateral(bytes32 marketId, address token, uint256 rawAmount) external;
    function borrow(bytes32 marketId, uint256 assets) external;
    function repay(bytes32 marketId, uint256 assets) external returns (uint256 actualRepaid);
    function repayOnBehalf(bytes32 marketId, address borrower, uint256 assets) external returns (uint256 actualRepaid);
    function repayMax(bytes32 marketId) external returns (uint256 actualRepaid);

    function executeLiquidation(
        bytes32 marketId,
        address borrower,
        address collateralToken,
        address liquidator,
        uint256 repayAmount,
        uint256 seizeRawAmount
    ) external returns (uint256 actualRepaid);
}
