// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {MockUSDC} from "./MockUSDC.sol";
import {MockB20Token} from "./MockB20Token.sol";

/// @title MergedTestnetFaucet
/// @notice Base Sepolia (84532) wallet-signed faucet minting test mUSDC and all configured mock B20 stocks in one transaction.
contract MergedTestnetFaucet is AccessControl {
    uint256 public constant BASE_SEPOLIA_CHAIN_ID = 84532;
    uint256 public constant COOLDOWN_SECONDS = 60;

    uint256 public constant USDC_BUNDLE_AMOUNT = 10_000e6;
    uint256 public constant STOCK_BUNDLE_AMOUNT = 50e18;

    MockUSDC public immutable usdc;
    address[] private _stockTokens;

    mapping(address => uint256) public lastClaimAt;

    event TestTokensClaimed(address indexed recipient, uint256 usdcAmount, uint256 stockAmountEach, uint256 stockCount);

    error UnsupportedChain(uint256 chainId);
    error CooldownActive(uint256 secondsRemaining);
    error ZeroAddress();

    constructor(address admin, address usdc_, address[] memory stockTokens_) {
        if (block.chainid != BASE_SEPOLIA_CHAIN_ID && block.chainid != 31337) {
            revert UnsupportedChain(block.chainid);
        }
        if (admin == address(0) || usdc_ == address(0)) revert ZeroAddress();
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        usdc = MockUSDC(usdc_);
        for (uint256 i = 0; i < stockTokens_.length; ++i) {
            if (stockTokens_[i] == address(0)) revert ZeroAddress();
            _stockTokens.push(stockTokens_[i]);
        }
    }

    function addStockToken(address token) external onlyRole(DEFAULT_ADMIN_ROLE) {
        if (token == address(0)) revert ZeroAddress();
        _stockTokens.push(token);
    }

    function getStockTokens() external view returns (address[] memory) {
        return _stockTokens;
    }

    /// @notice Called directly by any connected Base Sepolia wallet to mint test mUSDC and all allowlisted mock stocks.
    function claimBundle() external {
        if (block.chainid != BASE_SEPOLIA_CHAIN_ID && block.chainid != 31337) {
            revert UnsupportedChain(block.chainid);
        }
        uint256 prev = lastClaimAt[msg.sender];
        if (prev != 0 && block.timestamp < prev + COOLDOWN_SECONDS) {
            revert CooldownActive((prev + COOLDOWN_SECONDS) - block.timestamp);
        }

        lastClaimAt[msg.sender] = block.timestamp;

        usdc.mint(msg.sender, USDC_BUNDLE_AMOUNT);
        uint256 len = _stockTokens.length;
        for (uint256 i = 0; i < len; ++i) {
            MockB20Token(_stockTokens[i]).mint(msg.sender, STOCK_BUNDLE_AMOUNT);
        }

        emit TestTokensClaimed(msg.sender, USDC_BUNDLE_AMOUNT, STOCK_BUNDLE_AMOUNT, len);
    }

    function secondsUntilNextClaim(address account) external view returns (uint256) {
        uint256 prev = lastClaimAt[account];
        if (prev == 0 || block.timestamp >= prev + COOLDOWN_SECONDS) {
            return 0;
        }
        return (prev + COOLDOWN_SECONDS) - block.timestamp;
    }
}
