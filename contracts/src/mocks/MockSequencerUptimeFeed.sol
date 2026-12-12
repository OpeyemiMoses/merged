// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {IAggregatorV3} from "../interfaces/IAggregatorV3.sol";

/// @title MockSequencerUptimeFeed
/// @notice Base Sepolia testnet-only Chainlink L2 Sequencer Uptime Feed mock.
/// @dev answer == 0 means sequencer is UP; answer == 1 means sequencer is DOWN.
contract MockSequencerUptimeFeed is IAggregatorV3, AccessControl {
    bool public constant IS_TEST_ORACLE = true;

    bytes32 public constant FEED_ADMIN_ROLE = keccak256("FEED_ADMIN_ROLE");

    uint8 public constant override decimals = 0;
    string public constant override description = "Mock Base L2 Sequencer Uptime Feed (Testnet)";
    uint256 public constant override version = 1;

    uint80 private _roundId = 1;
    int256 private _answer; // 0 = up, 1 = down
    uint256 private _startedAt;
    uint256 private _updatedAt;

    constructor(address admin) {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(FEED_ADMIN_ROLE, admin);
        _answer = 0;
        // Start with elapsed > grace period in tests when timestamp allows
        _startedAt = block.timestamp > 7200 ? block.timestamp - 7200 : 1;
        _updatedAt = block.timestamp;
    }

    function setSequencerStatus(bool isDown, uint256 startedAt_) external onlyRole(FEED_ADMIN_ROLE) {
        _roundId += 1;
        _answer = isDown ? int256(1) : int256(0);
        _startedAt = startedAt_;
        _updatedAt = block.timestamp;
    }

    function getRoundData(uint80)
        external
        view
        override
        returns (uint80, int256, uint256, uint256, uint80)
    {
        return (_roundId, _answer, _startedAt, _updatedAt, _roundId);
    }

    function latestRoundData()
        external
        view
        override
        returns (uint80, int256, uint256, uint256, uint80)
    {
        return (_roundId, _answer, _startedAt, _updatedAt, _roundId);
    }
}
