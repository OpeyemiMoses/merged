// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title IOracleAdapter
/// @notice Unified price & collateral valuation interface with fail-safe validation.
interface IOracleAdapter {
    struct PriceData {
        uint256 price; // Raw feed price in `decimals`
        uint8 decimals;
        uint256 updatedAt;
        bool valid;
        bytes32 sourceId;
        bool priceIncludesMultiplier;
    }

    struct FeedConfig {
        address feed;
        uint8 expectedDecimals;
        uint256 maxAge;
        bytes32 sourceId;
        bool priceIncludesMultiplier;
        bool isB20;
        bool oraclePaused;
        bool corporateActionHalted;
        bool configured;
    }

    event OracleConfigured(
        address indexed token,
        address indexed feed,
        uint8 expectedDecimals,
        uint256 maxAge,
        bytes32 sourceId,
        bool priceIncludesMultiplier,
        bool isB20
    );

    event OracleStatusChanged(
        address indexed token,
        bool oraclePaused,
        bool corporateActionHalted
    );

    event SequencerFeedUpdated(address indexed sequencerFeed, uint256 gracePeriod);

    function getPrice(address token) external view returns (PriceData memory);

    /// @notice Computes the 18-decimal USD value of `rawAmount` of `token`, avoiding B20 multiplier double-counting.
    /// @return valueUsdWad USD value scaled to 1e18 (rounds down for protocol solvency).
    /// @return valid False if feed is unconfigured, stale, non-positive, paused, halted, or sequencer is unavailable.
    /// @return updatedAt Last feed timestamp.
    function getCollateralValueUsd(address token, uint256 rawAmount)
        external
        view
        returns (uint256 valueUsdWad, bool valid, uint256 updatedAt);

    /// @notice Computes the raw token amount equivalent to `usdValueWad`, rounding down (for bounded liquidation seizure).
    function getRawAmountForUsdDown(address token, uint256 usdValueWad)
        external
        view
        returns (uint256 rawAmount, bool valid);

    function isSequencerUp() external view returns (bool);
    function getFeedConfig(address token) external view returns (FeedConfig memory);
}
