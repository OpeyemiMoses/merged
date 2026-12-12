// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";

/// @title MockUSDC
/// @notice Base Sepolia testnet-only mock USDC (6 decimals).
/// @dev Clearly labeled test token. Never deploy or represent as real mainnet USDC.
contract MockUSDC is ERC20, AccessControl {
    bool public constant IS_TEST_ASSET = true;
    string public constant DISCLAIMER = "Test asset - Base Sepolia mock USDC only";

    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");

    constructor(address admin) ERC20("Mock Test USDC (Merged)", "mUSDC") {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(MINTER_ROLE, admin);
    }

    function decimals() public pure override returns (uint8) {
        return 6;
    }

    function mint(address to, uint256 amount) external onlyRole(MINTER_ROLE) {
        _mint(to, amount);
    }
}
