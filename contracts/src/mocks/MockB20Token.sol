// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {IB20Token} from "../interfaces/IB20Token.sol";
import {MergedMath} from "../libraries/MergedMath.sol";

/// @title MockB20Token
/// @notice Base Sepolia testnet-only B20-compatible mock equity token.
/// @dev Explicitly labeled "Test asset — not a real stock". Simulates B20 corporate-action
///      multiplier updates and optional transfer-policy restrictions / pauses.
contract MockB20Token is ERC20, AccessControl, IB20Token {
    using MergedMath for uint256;

    bool public constant IS_TEST_ASSET = true;
    string public constant DISCLAIMER = "Test asset - not a real stock";

    bytes32 public constant ISSUER_ADMIN_ROLE = keccak256("ISSUER_ADMIN_ROLE");

    uint256 private _multiplier; // 1e18 = 1.0x
    bool public transfersPaused;
    mapping(address => bool) public transferBlocked;

    event MultiplierUpdated(uint256 oldMultiplier, uint256 newMultiplier);
    event TransfersPausedUpdated(bool paused);
    event AddressBlockUpdated(address indexed account, bool blocked);

    error InvalidMultiplier();
    error TransfersArePaused();
    error TransferBlockedForAddress(address account);

    constructor(string memory name_, string memory symbol_, address admin) ERC20(name_, symbol_) {
        _multiplier = MergedMath.WAD;
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(ISSUER_ADMIN_ROLE, admin);
    }

    function mint(address to, uint256 rawAmount) external onlyRole(ISSUER_ADMIN_ROLE) {
        _mint(to, rawAmount);
    }

    /// @notice Simulates a corporate action (e.g., stock split or dividend adjustment).
    function setMultiplier(uint256 newMultiplier) external onlyRole(ISSUER_ADMIN_ROLE) {
        if (newMultiplier == 0) revert InvalidMultiplier();
        uint256 old = _multiplier;
        _multiplier = newMultiplier;
        emit MultiplierUpdated(old, newMultiplier);
    }

    /// @notice Simulates a B20 issuer transfer halt.
    function setTransfersPaused(bool paused) external onlyRole(ISSUER_ADMIN_ROLE) {
        transfersPaused = paused;
        emit TransfersPausedUpdated(paused);
    }

    /// @notice Simulates a B20 transfer-policy restriction on an address.
    function setAddressBlocked(address account, bool blocked) external onlyRole(ISSUER_ADMIN_ROLE) {
        transferBlocked[account] = blocked;
        emit AddressBlockUpdated(account, blocked);
    }

    /// @inheritdoc IB20Token
    function multiplier() external view override returns (uint256) {
        return _multiplier;
    }

    /// @inheritdoc IB20Token
    function scaledBalanceOf(address account) external view override returns (uint256) {
        return toScaledBalance(balanceOf(account));
    }

    /// @inheritdoc IB20Token
    function toScaledBalance(uint256 rawAmount) public view override returns (uint256) {
        return rawAmount.wadMulDown(_multiplier);
    }

    /// @inheritdoc IB20Token
    function toRawBalance(uint256 scaledAmount) public view override returns (uint256) {
        return scaledAmount.wadDivDown(_multiplier);
    }

    function _update(address from, address to, uint256 value) internal override {
        if (from != address(0) && to != address(0)) {
            if (transfersPaused) revert TransfersArePaused();
            if (transferBlocked[from]) revert TransferBlockedForAddress(from);
            if (transferBlocked[to]) revert TransferBlockedForAddress(to);
        }
        super._update(from, to, value);
    }
}
