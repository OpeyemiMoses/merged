// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";

/// @title MergedMath
/// @notice Fixed-point math constants and explicitly directed rounding helpers for Merged.
/// @dev All protocol math uses integer fixed-point arithmetic only (no floating point).
library MergedMath {
    /// @notice 18-decimal precision for ratios, health factors, and USD valuations.
    uint256 internal constant WAD = 1e18;

    /// @notice 27-decimal precision for interest rates and cumulative borrow indices.
    uint256 internal constant RAY = 1e27;

    /// @notice Basis points denominator (100% = 10_000).
    uint256 internal constant BPS = 10_000;

    /// @notice Seconds per year used for APR -> per-second rate conversion.
    uint256 internal constant SECONDS_PER_YEAR = 365 days;

    function wadMulDown(uint256 a, uint256 b) internal pure returns (uint256) {
        return Math.mulDiv(a, b, WAD, Math.Rounding.Floor);
    }

    function wadMulUp(uint256 a, uint256 b) internal pure returns (uint256) {
        return Math.mulDiv(a, b, WAD, Math.Rounding.Ceil);
    }

    function wadDivDown(uint256 a, uint256 b) internal pure returns (uint256) {
        return Math.mulDiv(a, WAD, b, Math.Rounding.Floor);
    }

    function wadDivUp(uint256 a, uint256 b) internal pure returns (uint256) {
        return Math.mulDiv(a, WAD, b, Math.Rounding.Ceil);
    }

    function rayMulDown(uint256 a, uint256 b) internal pure returns (uint256) {
        return Math.mulDiv(a, b, RAY, Math.Rounding.Floor);
    }

    function rayMulUp(uint256 a, uint256 b) internal pure returns (uint256) {
        return Math.mulDiv(a, b, RAY, Math.Rounding.Ceil);
    }

    function rayDivDown(uint256 a, uint256 b) internal pure returns (uint256) {
        return Math.mulDiv(a, RAY, b, Math.Rounding.Floor);
    }

    function rayDivUp(uint256 a, uint256 b) internal pure returns (uint256) {
        return Math.mulDiv(a, RAY, b, Math.Rounding.Ceil);
    }

    function bpsMulDown(uint256 a, uint256 bps) internal pure returns (uint256) {
        return Math.mulDiv(a, bps, BPS, Math.Rounding.Floor);
    }

    function bpsMulUp(uint256 a, uint256 bps) internal pure returns (uint256) {
        return Math.mulDiv(a, bps, BPS, Math.Rounding.Ceil);
    }

    /// @notice Normalizes a token amount with `tokenDecimals` into 18-decimal WAD.
    function toWad(uint256 amount, uint8 tokenDecimals) internal pure returns (uint256) {
        if (tokenDecimals == 18) return amount;
        if (tokenDecimals < 18) return amount * (10 ** (18 - tokenDecimals));
        return amount / (10 ** (tokenDecimals - 18));
    }

    /// @notice Converts an 18-decimal WAD amount into `tokenDecimals`, rounding down.
    function fromWadDown(uint256 wadAmount, uint8 tokenDecimals) internal pure returns (uint256) {
        if (tokenDecimals == 18) return wadAmount;
        if (tokenDecimals < 18) return wadAmount / (10 ** (18 - tokenDecimals));
        return wadAmount * (10 ** (tokenDecimals - 18));
    }

    /// @notice Converts an 18-decimal WAD amount into `tokenDecimals`, rounding up.
    function fromWadUp(uint256 wadAmount, uint8 tokenDecimals) internal pure returns (uint256) {
        if (tokenDecimals == 18) return wadAmount;
        if (tokenDecimals < 18) {
            uint256 scale = 10 ** (18 - tokenDecimals);
            return Math.ceilDiv(wadAmount, scale);
        }
        return wadAmount * (10 ** (tokenDecimals - 18));
    }
}
