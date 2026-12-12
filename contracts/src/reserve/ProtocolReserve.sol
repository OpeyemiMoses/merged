// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IProtocolReserve} from "../interfaces/IProtocolReserve.sol";

/// @title ProtocolReserve
/// @notice Transparent custodian for the protocol's share of borrower interest.
/// @dev Enforces a governance timelock and a reserve floor. Never allows unbounded owner sweeps.
contract ProtocolReserve is IProtocolReserve, AccessControl, ReentrancyGuard {
    using SafeERC20 for IERC20;

    bytes32 public constant GOVERNANCE_ROLE = keccak256("GOVERNANCE_ROLE");
    bytes32 public constant POOL_ROLE = keccak256("POOL_ROLE");

    struct WithdrawalProposal {
        address recipient;
        uint256 amount;
        uint256 executeAfter;
        bool executed;
        bool cancelled;
    }

    IERC20 public immutable asset;
    uint256 public immutable timelockDelay;
    uint256 public reserveFloor;

    mapping(bytes32 => uint256) public reservesByMarket;
    mapping(bytes32 => WithdrawalProposal) public proposals;
    uint256 private _nonce;

    error ZeroAddress();
    error ZeroAmount();
    error BelowReserveFloor();
    error ProposalNotFound();
    error ProposalAlreadyProcessed();
    error TimelockNotElapsed();

    constructor(address _asset, address governance, uint256 _timelockDelay, uint256 _reserveFloor) {
        if (_asset == address(0) || governance == address(0)) revert ZeroAddress();
        asset = IERC20(_asset);
        timelockDelay = _timelockDelay;
        reserveFloor = _reserveFloor;

        _grantRole(DEFAULT_ADMIN_ROLE, governance);
        _grantRole(GOVERNANCE_ROLE, governance);
        emit ReserveFloorUpdated(_reserveFloor);
    }

    /// @inheritdoc IProtocolReserve
    function notifyReserveTransfer(bytes32 marketId, uint256 amount) external override onlyRole(POOL_ROLE) {
        reservesByMarket[marketId] += amount;
        emit ReserveRecorded(marketId, msg.sender, amount);
    }

    function setReserveFloor(uint256 newFloor) external onlyRole(GOVERNANCE_ROLE) {
        reserveFloor = newFloor;
        emit ReserveFloorUpdated(newFloor);
    }

    function proposeWithdrawal(address recipient, uint256 amount)
        external
        onlyRole(GOVERNANCE_ROLE)
        returns (bytes32 proposalId)
    {
        if (recipient == address(0)) revert ZeroAddress();
        if (amount == 0) revert ZeroAmount();

        uint256 balance = asset.balanceOf(address(this));
        if (balance < amount || balance - amount < reserveFloor) {
            revert BelowReserveFloor();
        }

        proposalId = keccak256(abi.encode(recipient, amount, block.timestamp, ++_nonce));
        uint256 executeAfter = block.timestamp + timelockDelay;

        proposals[proposalId] = WithdrawalProposal({
            recipient: recipient,
            amount: amount,
            executeAfter: executeAfter,
            executed: false,
            cancelled: false
        });

        emit WithdrawalProposed(proposalId, recipient, amount, executeAfter);
    }

    function executeWithdrawal(bytes32 proposalId) external onlyRole(GOVERNANCE_ROLE) nonReentrant {
        WithdrawalProposal storage p = proposals[proposalId];
        if (p.recipient == address(0)) revert ProposalNotFound();
        if (p.executed || p.cancelled) revert ProposalAlreadyProcessed();
        if (block.timestamp < p.executeAfter) revert TimelockNotElapsed();

        uint256 balance = asset.balanceOf(address(this));
        if (balance < p.amount || balance - p.amount < reserveFloor) {
            revert BelowReserveFloor();
        }

        p.executed = true;
        asset.safeTransfer(p.recipient, p.amount);

        emit WithdrawalExecuted(proposalId, p.recipient, p.amount);
    }

    function cancelWithdrawal(bytes32 proposalId) external onlyRole(GOVERNANCE_ROLE) {
        WithdrawalProposal storage p = proposals[proposalId];
        if (p.recipient == address(0)) revert ProposalNotFound();
        if (p.executed || p.cancelled) revert ProposalAlreadyProcessed();

        p.cancelled = true;
        emit WithdrawalCancelled(proposalId);
    }
}
