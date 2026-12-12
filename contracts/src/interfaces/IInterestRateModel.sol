// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title IInterestRateModel
/// @notice Kinked utilization-based interest rate model in RAY (1e27) precision.
interface IInterestRateModel {
    function baseRatePerYearRay() external view returns (uint256);
    function optimalUtilizationRay() external view returns (uint256);
    function slope1PerYearRay() external view returns (uint256);
    function slope2PerYearRay() external view returns (uint256);

    function getUtilization(uint256 totalCash, uint256 totalBorrows, uint256 totalReserves)
        external
        pure
        returns (uint256 utilizationRay);

    function getBorrowRatePerYear(uint256 utilizationRay) external view returns (uint256 borrowRateRay);

    function getBorrowRatePerSecond(uint256 utilizationRay) external view returns (uint256 borrowRatePerSecondRay);

    function getSupplyRatePerYear(uint256 utilizationRay, uint256 reserveFactorBps)
        external
        view
        returns (uint256 supplyRateRay);
}
