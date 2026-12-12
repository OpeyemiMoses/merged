// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {MockUSDC} from "./MockUSDC.sol";
import {MockB20Token} from "./MockB20Token.sol";

/// @title MergedTestnetFaucet
/// @notice Base Sepolia (84532) wallet-signed faucet minting test mUSDC, mAAPL, and mNVDA in one transaction.
contract MergedTestnetFaucet is AccessControl {
    uint256 public constant BASE_SEPOLIA_CHAIN_ID = 84532;
    uint256 public constant COOLDOWN_SECONDS = 60;

    uint256 public constant USDC_BUNDLE_AMOUNT = 10_000e6;
    uint256 public constant AAPL_BUNDLE_AMOUNT = 50e18;
    uint256 public constant NVDA_BUNDLE_AMOUNT = 50e18;

    MockUSDC public immutable usdc;
    MockB20Token public immutable mAapl;
    MockB20Token public immutable mNvda;

    mapping(address => uint256) public lastClaimAt;

    event TestTokensClaimed(
        address indexed recipient,
        uint256 usdcAmount,
        uint256 aaplAmount,
        uint256 nvdaAmount
    );

    error UnsupportedChain(uint256 chainId);
    error CooldownActive(uint256 secondsRemaining);

    constructor(address admin, address usdc_, address mAapl_, address mNvda_) {
        if (block.chainid != BASE_SEPOLIA_CHAIN_ID && block.chainid != 31337) {
            revert UnsupportedChain(block.chainid);
        }
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        usdc = MockUSDC(usdc_);
        mAapl = MockB20Token(mAapl_);
        mNvda = MockB20Token(mNvda_);
    }

    /// @notice Called directly by any connected Base Sepolia wallet to mint test collateral and mUSDC.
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
        mAapl.mint(msg.sender, AAPL_BUNDLE_AMOUNT);
        mNvda.mint(msg.sender, NVDA_BUNDLE_AMOUNT);

        emit TestTokensClaimed(msg.sender, USDC_BUNDLE_AMOUNT, AAPL_BUNDLE_AMOUNT, NVDA_BUNDLE_AMOUNT);
    }

    function secondsUntilNextClaim(address account) external view returns (uint256) {
        uint256 prev = lastClaimAt[account];
        if (prev == 0 || block.timestamp >= prev + COOLDOWN_SECONDS) {
            return 0;
        }
        return (prev + COOLDOWN_SECONDS) - block.timestamp;
    }
}
