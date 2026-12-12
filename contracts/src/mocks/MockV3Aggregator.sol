// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {IAggregatorV3} from "../interfaces/IAggregatorV3.sol";

/// @title MockV3Aggregator
/// @notice Base Sepolia testnet-only Chainlink AggregatorV3-compatible mock price feed.
/// @dev Swappable with official Chainlink Coinbase B20 Tokenized Equity feeds.
contract MockV3Aggregator is IAggregatorV3, AccessControl {
    bool public constant IS_TEST_ORACLE = true;

    bytes32 public constant FEED_ADMIN_ROLE = keccak256("FEED_ADMIN_ROLE");

    uint8 public immutable override decimals;
    string public override description;
    uint256 public constant override version = 4;

    uint80 private _roundId;
    int256 private _answer;
    uint256 private _startedAt;
    uint256 private _updatedAt;
    uint80 private _answeredInRound;

    event AnswerUpdated(int256 indexed current, uint256 indexed roundId, uint256 updatedAt);

    constructor(uint8 _decimals, string memory _description, int256 initialAnswer, address admin) {
        decimals = _decimals;
        description = _description;
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(FEED_ADMIN_ROLE, admin);

        _roundId = 1;
        _answer = initialAnswer;
        _startedAt = block.timestamp;
        _updatedAt = block.timestamp;
        _answeredInRound = 1;
    }

    function updateAnswer(int256 newAnswer) external onlyRole(FEED_ADMIN_ROLE) {
        _roundId += 1;
        _answer = newAnswer;
        _startedAt = block.timestamp;
        _updatedAt = block.timestamp;
        _answeredInRound = _roundId;
        emit AnswerUpdated(newAnswer, _roundId, _updatedAt);
    }

    /// @notice Test helper to simulate stale timestamps or incomplete rounds.
    function updateRoundData(uint80 roundId_, int256 answer_, uint256 updatedAt_, uint80 answeredInRound_)
        external
        onlyRole(FEED_ADMIN_ROLE)
    {
        _roundId = roundId_;
        _answer = answer_;
        _startedAt = updatedAt_;
        _updatedAt = updatedAt_;
        _answeredInRound = answeredInRound_;
        emit AnswerUpdated(answer_, roundId_, updatedAt_);
    }

    function getRoundData(uint80)
        external
        view
        override
        returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)
    {
        return (_roundId, _answer, _startedAt, _updatedAt, _answeredInRound);
    }

    function latestRoundData()
        external
        view
        override
        returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)
    {
        return (_roundId, _answer, _startedAt, _updatedAt, _answeredInRound);
    }
}
