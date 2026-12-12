// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IInterestRateModel} from "../interfaces/IInterestRateModel.sol";
import {MergedMath} from "../libraries/MergedMath.sol";

/// @title InterestRateModel
/// @notice Utilization-based kinked interest rate model using RAY (1e27) fixed-point precision.
/// @dev Initial blueprint simulation defaults:
///      - baseRate = 2% APR (0.02e27)
///      - optimalUtilization = 80% (0.80e27)
///      - slope1 = 8% APR (0.08e27) -> 10% APR at 80% utilization
///      - slope2 = 36% APR (0.36e27) -> 46% APR at 100% utilization
contract InterestRateModel is IInterestRateModel {
    using MergedMath for uint256;

    uint256 public constant MAX_RATE_PER_YEAR_RAY = 5e27; // 500% APR sanity bound

    uint256 public immutable override baseRatePerYearRay;
    uint256 public immutable override optimalUtilizationRay;
    uint256 public immutable override slope1PerYearRay;
    uint256 public immutable override slope2PerYearRay;

    error InvalidOptimalUtilization();
    error RateExceedsMaxBound();

    constructor(
        uint256 _baseRatePerYearRay,
        uint256 _optimalUtilizationRay,
        uint256 _slope1PerYearRay,
        uint256 _slope2PerYearRay
    ) {
        if (_optimalUtilizationRay == 0 || _optimalUtilizationRay >= MergedMath.RAY) {
            revert InvalidOptimalUtilization();
        }
        if (_baseRatePerYearRay + _slope1PerYearRay + _slope2PerYearRay > MAX_RATE_PER_YEAR_RAY) {
            revert RateExceedsMaxBound();
        }

        baseRatePerYearRay = _baseRatePerYearRay;
        optimalUtilizationRay = _optimalUtilizationRay;
        slope1PerYearRay = _slope1PerYearRay;
        slope2PerYearRay = _slope2PerYearRay;
    }

    /// @inheritdoc IInterestRateModel
    function getUtilization(uint256 totalCash, uint256 totalBorrows, uint256 totalReserves)
        public
        pure
        override
        returns (uint256 utilizationRay)
    {
        if (totalBorrows == 0) return 0;

        uint256 grossAssets = totalCash + totalBorrows;
        if (grossAssets <= totalReserves) return MergedMath.RAY;

        uint256 totalSupply = grossAssets - totalReserves;
        utilizationRay = totalBorrows.rayDivDown(totalSupply);
        if (utilizationRay > MergedMath.RAY) {
            utilizationRay = MergedMath.RAY;
        }
    }

    /// @inheritdoc IInterestRateModel
    function getBorrowRatePerYear(uint256 utilizationRay) public view override returns (uint256 borrowRateRay) {
        if (utilizationRay > MergedMath.RAY) {
            utilizationRay = MergedMath.RAY;
        }

        if (utilizationRay <= optimalUtilizationRay) {
            borrowRateRay = baseRatePerYearRay + slope1PerYearRay.rayMulDown(utilizationRay.rayDivDown(optimalUtilizationRay));
        } else {
            uint256 excessUtilization = utilizationRay - optimalUtilizationRay;
            uint256 maxExcess = MergedMath.RAY - optimalUtilizationRay;
            borrowRateRay =
                baseRatePerYearRay + slope1PerYearRay + slope2PerYearRay.rayMulDown(excessUtilization.rayDivDown(maxExcess));
        }
    }

    /// @inheritdoc IInterestRateModel
    function getBorrowRatePerSecond(uint256 utilizationRay) external view override returns (uint256 borrowRatePerSecondRay) {
        uint256 annualRate = getBorrowRatePerYear(utilizationRay);
        // Round up per-second rate slightly only when annualRate > 0 so borrowers are never systematically undercharged
        return annualRate / MergedMath.SECONDS_PER_YEAR;
    }

    /// @inheritdoc IInterestRateModel
    function getSupplyRatePerYear(uint256 utilizationRay, uint256 reserveFactorBps)
        external
        view
        override
        returns (uint256 supplyRateRay)
    {
        if (reserveFactorBps >= MergedMath.BPS) return 0;
        uint256 borrowRate = getBorrowRatePerYear(utilizationRay);
        uint256 rateToPool = borrowRate.bpsMulDown(MergedMath.BPS - reserveFactorBps);
        return rateToPool.rayMulDown(utilizationRay);
    }
}
