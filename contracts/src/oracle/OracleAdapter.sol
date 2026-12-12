// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {IAggregatorV3} from "../interfaces/IAggregatorV3.sol";
import {IB20Token} from "../interfaces/IB20Token.sol";
import {IOracleAdapter} from "../interfaces/IOracleAdapter.sol";
import {MergedMath} from "../libraries/MergedMath.sol";

/// @title OracleAdapter
/// @notice Chainlink AggregatorV3 adapter with L2 sequencer uptime validation, freshness checks,
///         corporate-action halts, and B20 multiplier double-counting prevention.
/// @dev Onchain source of truth for collateral pricing. Never trusts offchain frontend prices.
contract OracleAdapter is IOracleAdapter, AccessControl {
    using MergedMath for uint256;

    bytes32 public constant ORACLE_ADMIN_ROLE = keccak256("ORACLE_ADMIN_ROLE");
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");

    /// @notice Optional Base L2 Sequencer Uptime Feed (Chainlink AggregatorV3).
    IAggregatorV3 public sequencerUptimeFeed;

    /// @notice Mandatory recovery grace period after sequencer comes back online.
    uint256 public sequencerGracePeriod;

    mapping(address => FeedConfig) private _feeds;

    error ZeroAddress();
    error InvalidMaxAge();
    error FeedNotConfigured();

    constructor(
        address admin,
        address pauser,
        address _sequencerUptimeFeed,
        uint256 _sequencerGracePeriod
    ) {
        if (admin == address(0) || pauser == address(0)) revert ZeroAddress();
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(ORACLE_ADMIN_ROLE, admin);
        _grantRole(PAUSER_ROLE, pauser);

        sequencerUptimeFeed = IAggregatorV3(_sequencerUptimeFeed);
        sequencerGracePeriod = _sequencerGracePeriod;
        emit SequencerFeedUpdated(_sequencerUptimeFeed, _sequencerGracePeriod);
    }

    function setSequencerFeed(address _sequencerUptimeFeed, uint256 _sequencerGracePeriod)
        external
        onlyRole(ORACLE_ADMIN_ROLE)
    {
        sequencerUptimeFeed = IAggregatorV3(_sequencerUptimeFeed);
        sequencerGracePeriod = _sequencerGracePeriod;
        emit SequencerFeedUpdated(_sequencerUptimeFeed, _sequencerGracePeriod);
    }

    function configureFeed(
        address token,
        address feed,
        uint8 expectedDecimals,
        uint256 maxAge,
        bytes32 sourceId,
        bool priceIncludesMultiplier,
        bool isB20
    ) external onlyRole(ORACLE_ADMIN_ROLE) {
        if (token == address(0) || feed == address(0)) revert ZeroAddress();
        if (maxAge == 0) revert InvalidMaxAge();

        _feeds[token] = FeedConfig({
            feed: feed,
            expectedDecimals: expectedDecimals,
            maxAge: maxAge,
            sourceId: sourceId,
            priceIncludesMultiplier: priceIncludesMultiplier,
            isB20: isB20,
            oraclePaused: false,
            corporateActionHalted: false,
            configured: true
        });

        emit OracleConfigured(token, feed, expectedDecimals, maxAge, sourceId, priceIncludesMultiplier, isB20);
    }

    function setOracleStatus(address token, bool oraclePaused, bool corporateActionHalted)
        external
        onlyRole(PAUSER_ROLE)
    {
        if (!_feeds[token].configured) revert FeedNotConfigured();
        _feeds[token].oraclePaused = oraclePaused;
        _feeds[token].corporateActionHalted = corporateActionHalted;
        emit OracleStatusChanged(token, oraclePaused, corporateActionHalted);
    }

    /// @inheritdoc IOracleAdapter
    function getFeedConfig(address token) external view override returns (FeedConfig memory) {
        return _feeds[token];
    }

    /// @inheritdoc IOracleAdapter
    function isSequencerUp() public view override returns (bool) {
        if (address(sequencerUptimeFeed) == address(0)) {
            return true;
        }

        try sequencerUptimeFeed.latestRoundData() returns (
            uint80,
            int256 answer,
            uint256 startedAt,
            uint256 updatedAt,
            uint80
        ) {
            // Chainlink L2 Sequencer Uptime Feed: answer == 0 means UP; answer == 1 means DOWN.
            if (answer != 0) return false;
            if (startedAt == 0 || updatedAt == 0 || startedAt > block.timestamp) return false;
            if (block.timestamp - startedAt <= sequencerGracePeriod) return false;
            return true;
        } catch {
            return false;
        }
    }

    /// @inheritdoc IOracleAdapter
    function getPrice(address token) public view override returns (PriceData memory data) {
        FeedConfig memory cfg = _feeds[token];
        data.sourceId = cfg.sourceId;
        data.priceIncludesMultiplier = cfg.priceIncludesMultiplier;
        data.decimals = cfg.expectedDecimals;

        if (!cfg.configured || cfg.oraclePaused || cfg.corporateActionHalted) {
            return data;
        }

        if (!isSequencerUp()) {
            return data;
        }

        IAggregatorV3 feed = IAggregatorV3(cfg.feed);

        try feed.decimals() returns (uint8 feedDecimals) {
            if (feedDecimals != cfg.expectedDecimals) {
                return data;
            }
        } catch {
            return data;
        }

        try feed.latestRoundData() returns (
            uint80 roundId,
            int256 answer,
            uint256,
            uint256 updatedAt,
            uint80 answeredInRound
        ) {
            if (answer <= 0) return data;
            if (updatedAt == 0 || updatedAt > block.timestamp) return data;
            if (answeredInRound < roundId) return data;
            if (block.timestamp - updatedAt > cfg.maxAge) {
                data.updatedAt = updatedAt;
                return data;
            }

            data.price = uint256(answer);
            data.updatedAt = updatedAt;
            data.valid = true;
            return data;
        } catch {
            return data;
        }
    }

    /// @inheritdoc IOracleAdapter
    function getCollateralValueUsd(address token, uint256 rawAmount)
        external
        view
        override
        returns (uint256 valueUsdWad, bool valid, uint256 updatedAt)
    {
        PriceData memory pd = getPrice(token);
        updatedAt = pd.updatedAt;
        if (!pd.valid) {
            return (0, false, updatedAt);
        }
        if (rawAmount == 0) {
            return (0, true, updatedAt);
        }

        FeedConfig memory cfg = _feeds[token];
        uint256 effectiveAmount = rawAmount;

        // Avoid double-counting B20 multiplier:
        // - If Chainlink feed already reports total-return value (priceIncludesMultiplier == true),
        //   multiply raw balance directly by feed price.
        // - If feed reports underlying share price (priceIncludesMultiplier == false),
        //   convert raw balance to share-equivalent balance via B20 toScaledBalance().
        if (cfg.isB20 && !cfg.priceIncludesMultiplier) {
            try IB20Token(token).toScaledBalance(rawAmount) returns (uint256 scaled) {
                effectiveAmount = scaled;
            } catch {
                return (0, false, updatedAt);
            }
        }

        uint8 tokenDecimals;
        try IERC20Metadata(token).decimals() returns (uint8 dec) {
            tokenDecimals = dec;
        } catch {
            return (0, false, updatedAt);
        }

        uint256 effectiveWad = MergedMath.toWad(effectiveAmount, tokenDecimals);
        uint256 priceWad = MergedMath.toWad(pd.price, pd.decimals);

        // Round down for collateral valuation so borrowing power is never overstated
        valueUsdWad = effectiveWad.wadMulDown(priceWad);
        valid = true;
    }

    /// @inheritdoc IOracleAdapter
    function getRawAmountForUsdDown(address token, uint256 usdValueWad)
        external
        view
        override
        returns (uint256 rawAmount, bool valid)
    {
        PriceData memory pd = getPrice(token);
        if (!pd.valid || pd.price == 0) {
            return (0, false);
        }
        if (usdValueWad == 0) {
            return (0, true);
        }

        uint8 tokenDecimals;
        try IERC20Metadata(token).decimals() returns (uint8 dec) {
            tokenDecimals = dec;
        } catch {
            return (0, false);
        }

        uint256 priceWad = MergedMath.toWad(pd.price, pd.decimals);
        // Round down so liquidator seizure never exceeds debt + liquidation incentive
        uint256 effectiveWad = usdValueWad.wadDivDown(priceWad);
        uint256 effectiveAmount = MergedMath.fromWadDown(effectiveWad, tokenDecimals);

        FeedConfig memory cfg = _feeds[token];
        if (cfg.isB20 && !cfg.priceIncludesMultiplier) {
            try IB20Token(token).toRawBalance(effectiveAmount) returns (uint256 raw) {
                rawAmount = raw;
            } catch {
                return (0, false);
            }
        } else {
            rawAmount = effectiveAmount;
        }

        valid = true;
    }
}
