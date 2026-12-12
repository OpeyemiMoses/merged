// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IPositionManager} from "../src/interfaces/IPositionManager.sol";
import {ILendingPool} from "../src/interfaces/ILendingPool.sol";
import {ICollateralVault} from "../src/interfaces/ICollateralVault.sol";
import {SupplyVault} from "../src/vault/SupplyVault.sol";
import {MockUSDC} from "../src/mocks/MockUSDC.sol";
import {MockB20Token} from "../src/mocks/MockB20Token.sol";
import {MockV3Aggregator} from "../src/mocks/MockV3Aggregator.sol";

/// @title SmokeTestBaseSepolia
/// @notice Executes live end-to-end supplier, isolated borrower, and unified portfolio flows
///         against the deployed Base Sepolia (84532) contracts listed in config/base-sepolia.json.
contract SmokeTestBaseSepolia is Script {
    uint256 internal constant BASE_SEPOLIA_CHAIN_ID = 84532;

    bytes32 public constant MARKET_AAPL = keccak256("MERGED_ISOLATED_mAAPL_USDC");
    bytes32 public constant MARKET_NVDA = keccak256("MERGED_ISOLATED_mNVDA_USDC");
    bytes32 public constant MARKET_PORTFOLIO = keccak256("MERGED_PORTFOLIO_B20_USDC");

    error WrongChain(uint256 chainId);

    struct LiveContracts {
        MockUSDC usdc;
        MockB20Token mAAPL;
        MockB20Token mNVDA;
        MockV3Aggregator aaplFeed;
        MockV3Aggregator nvdaFeed;
        ICollateralVault collateralVault;
        IPositionManager positionManager;
        ILendingPool aaplPool;
        SupplyVault aaplVault;
        ILendingPool nvdaPool;
        SupplyVault nvdaVault;
        ILendingPool portfolioPool;
        SupplyVault portfolioVault;
    }

    function run() external {
        if (block.chainid != BASE_SEPOLIA_CHAIN_ID) revert WrongChain(block.chainid);

        uint256 deployerKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address actor = vm.addr(deployerKey);

        LiveContracts memory c = _loadLiveConfig();

        vm.startBroadcast(deployerKey);

        // 1. Refresh mock Chainlink feeds so timestamps are guaranteed fresh
        c.aaplFeed.updateAnswer(200e8);
        c.nvdaFeed.updateAnswer(120e8);

        // 2. Mint clearly labeled testnet demo balances only if needed
        if (c.usdc.balanceOf(actor) < 150_000e6) {
            c.usdc.mint(actor, 250_000e6);
        }
        if (c.mAAPL.balanceOf(actor) < 200e18) {
            c.mAAPL.mint(actor, 500e18);
        }
        if (c.mNVDA.balanceOf(actor) < 200e18) {
            c.mNVDA.mint(actor, 500e18);
        }

        // =========================================================================
        // 3. ISOLATED MARKET E2E (mAAPL / USDC)
        // =========================================================================
        c.usdc.approve(address(c.aaplPool), 100_000e6);

        if (c.positionManager.getUserDebt(MARKET_AAPL, actor) == 0) {
            // 3a. Supplier deposits 50,000 mUSDC into ERC-4626 SupplyVault
            uint256 aaplShares = c.aaplVault.deposit(50_000e6, actor);
            require(aaplShares > 0, "aapl vault shares == 0");

            // 3b. Borrower deposits 100 mAAPL ($20,000 collateral -> $11,000 max borrow at 55% LTV)
            c.mAAPL.approve(address(c.collateralVault), 200e18);
            c.positionManager.depositCollateral(MARKET_AAPL, address(c.mAAPL), 100e18);

            // 3c. Borrow 5,000 mUSDC
            c.positionManager.borrow(MARKET_AAPL, 5_000e6);
        }

        uint256 debtAfterBorrow = c.positionManager.getUserDebt(MARKET_AAPL, actor);
        require(debtAfterBorrow >= 5_000e6, "borrow failed");

        // 3d. Partial repay 2,000 mUSDC (debt drops, collateral stays locked)
        c.positionManager.repay(MARKET_AAPL, 2_000e6);
        uint256 debtAfterPartial = c.positionManager.getUserDebt(MARKET_AAPL, actor);
        require(debtAfterPartial > 0 && debtAfterPartial < debtAfterBorrow, "partial repay failed");
        require(c.collateralVault.rawCollateralOf(MARKET_AAPL, actor, address(c.mAAPL)) == 100e18, "collateral moved");

        // 3e. Full repay via repayMax() (zero residual dust)
        c.positionManager.repayMax(MARKET_AAPL);
        require(c.positionManager.scaledDebtOf(MARKET_AAPL, actor) == 0, "residual scaled debt");
        require(c.positionManager.getUserDebt(MARKET_AAPL, actor) == 0, "residual debt");

        // 3f. Withdraw full 100 mAAPL collateral cleanly
        c.positionManager.withdrawCollateral(MARKET_AAPL, address(c.mAAPL), 100e18);
        require(c.collateralVault.rawCollateralOf(MARKET_AAPL, actor, address(c.mAAPL)) == 0, "collateral not withdrawn");

        // 3g. Supplier withdraws 25,000 mUSDC (proving live withdrawal while leaving 25,000 mUSDC active liquidity)
        c.aaplVault.withdraw(25_000e6, actor, actor);

        // =========================================================================
        // 4. ISOLATED mNVDA VAULT LIQUIDITY SEED
        // =========================================================================
        c.usdc.approve(address(c.nvdaPool), 25_000e6);
        c.nvdaVault.deposit(25_000e6, actor);

        // =========================================================================
        // 5. UNIFIED PORTFOLIO MARKET E2E (mAAPL + mNVDA / USDC)
        // =========================================================================
        c.usdc.approve(address(c.portfolioPool), 100_000e6);
        c.portfolioVault.deposit(50_000e6, actor);

        // Diversified multi-asset collateral deposit: 50 mAAPL ($10,000) + 80 mNVDA ($9,600)
        c.mAAPL.approve(address(c.collateralVault), 200e18);
        c.mNVDA.approve(address(c.collateralVault), 200e18);
        c.positionManager.depositCollateral(MARKET_PORTFOLIO, address(c.mAAPL), 50e18);
        c.positionManager.depositCollateral(MARKET_PORTFOLIO, address(c.mNVDA), 80e18);

        // Borrow 4,000 mUSDC against unified B20 portfolio
        c.positionManager.borrow(MARKET_PORTFOLIO, 4_000e6);
        IPositionManager.PositionSummary memory portSummary = c.positionManager.getPositionSummary(MARKET_PORTFOLIO, actor);
        require(portSummary.oracleValid && portSummary.debtAssets >= 4_000e6, "portfolio borrow failed");

        // Repay full portfolio debt & withdraw half of each collateral asset
        c.positionManager.repayMax(MARKET_PORTFOLIO);
        require(c.positionManager.getUserDebt(MARKET_PORTFOLIO, actor) == 0, "portfolio repayMax failed");
        c.positionManager.withdrawCollateral(MARKET_PORTFOLIO, address(c.mAAPL), 25e18);
        c.positionManager.withdrawCollateral(MARKET_PORTFOLIO, address(c.mNVDA), 40e18);

        vm.stopBroadcast();

        console2.log("=== Base Sepolia Live E2E Smoke Test PASSED ===");
        console2.log("Isolated mAAPL Pool Available Liquidity:", c.aaplPool.availableLiquidity());
        console2.log("Isolated mNVDA Pool Available Liquidity:", c.nvdaPool.availableLiquidity());
        console2.log("Unified Portfolio Pool Available Liquidity:", c.portfolioPool.availableLiquidity());
        console2.log("Portfolio Remaining mAAPL Collateral:", c.collateralVault.rawCollateralOf(MARKET_PORTFOLIO, actor, address(c.mAAPL)));
        console2.log("Portfolio Remaining mNVDA Collateral:", c.collateralVault.rawCollateralOf(MARKET_PORTFOLIO, actor, address(c.mNVDA)));
    }

    function _loadLiveConfig() internal view returns (LiveContracts memory c) {
        string memory json = vm.readFile("../config/base-sepolia.json");
        c.usdc = MockUSDC(vm.parseJsonAddress(json, ".contracts.usdc"));
        c.collateralVault = ICollateralVault(vm.parseJsonAddress(json, ".contracts.collateralVault"));
        c.positionManager = IPositionManager(vm.parseJsonAddress(json, ".contracts.positionManager"));

        c.mAAPL = MockB20Token(vm.parseJsonAddress(json, ".mockMarkets.mAAPL"));
        c.mNVDA = MockB20Token(vm.parseJsonAddress(json, ".mockMarkets.mNVDA"));
        c.aaplFeed = MockV3Aggregator(vm.parseJsonAddress(json, ".mockMarkets.aaplFeed"));
        c.nvdaFeed = MockV3Aggregator(vm.parseJsonAddress(json, ".mockMarkets.nvdaFeed"));

        c.aaplPool = ILendingPool(vm.parseJsonAddress(json, ".mockMarkets.aaplPool"));
        c.aaplVault = SupplyVault(vm.parseJsonAddress(json, ".mockMarkets.aaplVault"));
        c.nvdaPool = ILendingPool(vm.parseJsonAddress(json, ".mockMarkets.nvdaPool"));
        c.nvdaVault = SupplyVault(vm.parseJsonAddress(json, ".mockMarkets.nvdaVault"));
        c.portfolioPool = ILendingPool(vm.parseJsonAddress(json, ".mockMarkets.portfolioPool"));
        c.portfolioVault = SupplyVault(vm.parseJsonAddress(json, ".mockMarkets.portfolioVault"));
    }
}
