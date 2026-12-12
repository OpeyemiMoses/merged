// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title ICollateralVault
/// @notice Non-reentrant custody vault holding B20 collateral separated by (marketId, user, token).
interface ICollateralVault {
    event CollateralDeposited(
        bytes32 indexed marketId,
        address indexed user,
        address indexed token,
        uint256 rawAmount,
        uint256 scaledAmount
    );
    event CollateralWithdrawn(
        bytes32 indexed marketId,
        address indexed user,
        address indexed token,
        address recipient,
        uint256 rawAmount,
        uint256 scaledAmount
    );
    event CollateralSeized(
        bytes32 indexed marketId,
        address indexed borrower,
        address indexed liquidator,
        address token,
        uint256 rawAmount,
        uint256 scaledAmount
    );

    function rawCollateralOf(bytes32 marketId, address user, address token) external view returns (uint256);
    function scaledCollateralOf(bytes32 marketId, address user, address token) external view returns (uint256);
    function totalRawCollateral(bytes32 marketId, address token) external view returns (uint256);

    function depositCollateral(bytes32 marketId, address user, address token, uint256 rawAmount)
        external
        returns (uint256 scaledAmount);
    function withdrawCollateral(
        bytes32 marketId,
        address user,
        address token,
        address recipient,
        uint256 rawAmount
    ) external returns (uint256 scaledAmount);
    function seizeCollateral(
        bytes32 marketId,
        address borrower,
        address token,
        address liquidator,
        uint256 rawAmount
    ) external returns (uint256 scaledAmount);
}
