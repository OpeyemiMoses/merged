// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title IProtocolReserve
/// @notice Transparent reserve custodian with governance timelock and reserve floor.
interface IProtocolReserve {
    event ReserveRecorded(bytes32 indexed marketId, address indexed pool, uint256 amount);
    event ReserveFloorUpdated(uint256 newFloor);
    event WithdrawalProposed(bytes32 indexed proposalId, address indexed recipient, uint256 amount, uint256 executeAfter);
    event WithdrawalExecuted(bytes32 indexed proposalId, address indexed recipient, uint256 amount);
    event WithdrawalCancelled(bytes32 indexed proposalId);

    function notifyReserveTransfer(bytes32 marketId, uint256 amount) external;
}
