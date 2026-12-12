// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";

/// @title IB20Token
/// @notice Interface for Coinbase-issued B20 tokenized equity tokens on Base.
/// @dev B20 extends ERC-20 with corporate-action multiplier and share-equivalent helpers.
///      Never assume 1 raw token unit permanently represents 1 equity share.
interface IB20Token is IERC20Metadata {
    /// @notice Current corporate-action multiplier scaled to 1e18 (e.g., 1e18 = 1.0x).
    function multiplier() external view returns (uint256);

    /// @notice Returns the share-equivalent balance of `account`.
    function scaledBalanceOf(address account) external view returns (uint256);

    /// @notice Converts a raw ERC-20 token amount to its share-equivalent amount.
    function toScaledBalance(uint256 rawAmount) external view returns (uint256);

    /// @notice Converts a share-equivalent amount back to raw ERC-20 token units.
    function toRawBalance(uint256 scaledAmount) external view returns (uint256);
}
