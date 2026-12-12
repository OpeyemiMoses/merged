// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {InterestRateModel} from "../src/interest/InterestRateModel.sol";
import {OracleAdapter} from "../src/oracle/OracleAdapter.sol";
import {MarketRegistry} from "../src/registry/MarketRegistry.sol";
import {IMarketRegistry} from "../src/interfaces/IMarketRegistry.sol";
import {ProtocolReserve} from "../src/reserve/ProtocolReserve.sol";
import {CollateralVault} from "../src/collateral/CollateralVault.sol";
import {LendingPool} from "../src/market/LendingPool.sol";
import {SupplyVault} from "../src/vault/SupplyVault.sol";
import {PositionManager} from "../src/positions/PositionManager.sol";
import {LiquidationEngine} from "../src/liquidation/LiquidationEngine.sol";
import {MockUSDC} from "../src/mocks/MockUSDC.sol";
import {MockB20Token} from "../src/mocks/MockB20Token.sol";
import {MockV3Aggregator} from "../src/mocks/MockV3Aggregator.sol";
import {MockSequencerUptimeFeed} from "../src/mocks/MockSequencerUptimeFeed.sol";

/// @title DeployBaseSepolia
/// @notice Base Sepolia (chainId 84532) & local Anvil (31337) deployment script for Merged.
/// @dev CRITICAL SAFETY GUARD: Reverts if executed on Base Mainnet (8453) or any non-testnet chain.
contract DeployBaseSepolia is Script {
    uint256 internal constant BASE_SEPOLIA_CHAIN_ID = 84532;
    uint256 internal constant LOCAL_ANVIL_CHAIN_ID = 31337;

    bytes32 public constant MARKET_AAPL = keccak256("MERGED_ISOLATED_mAAPL_USDC");
    bytes32 public constant MARKET_NVDA = keccak256("MERGED_ISOLATED_mNVDA_USDC");
    bytes32 public constant MARKET_PORTFOLIO = keccak256("MERGED_PORTFOLIO_B20_USDC");

    uint256 internal constant SEQUENCER_GRACE_PERIOD = 3600;
    uint256 internal constant ORACLE_MAX_AGE = 3600;
    uint16 internal constant RESERVE_FACTOR_BPS = 1_000; // 10%
    uint16 internal constant CLOSE_FACTOR_BPS = 5_000; // 50%

    error MainnetDeploymentForbidden(uint256 chainId);

    struct DeployedAddresses {
        address usdc;
        address sequencerFeed;
        address interestRateModel;
        address oracleAdapter;
        address marketRegistry;
        address protocolReserve;
        address collateralVault;
        address positionManager;
        address liquidationEngine;
        address mAAPL;
        address mNVDA;
        address aaplFeed;
        address nvdaFeed;
        address aaplPool;
        address aaplVault;
        address nvdaPool;
        address nvdaVault;
        address portfolioPool;
        address portfolioVault;
    }

    function run() external returns (DeployedAddresses memory deployed) {
        // Hard safety boundary: NEVER permit unaudited deployment outside Base Sepolia or local Anvil
        if (block.chainid != BASE_SEPOLIA_CHAIN_ID && block.chainid != LOCAL_ANVIL_CHAIN_ID) {
            revert MainnetDeploymentForbidden(block.chainid);
        }

        uint256 deployerKey = vm.envOr("DEPLOYER_PRIVATE_KEY", uint256(0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80));
        address deployer = vm.addr(deployerKey);

        address governance = vm.envOr("GOVERNANCE_ADMIN", deployer);
        address marketAdmin = vm.envOr("MARKET_CONFIG_ADMIN", deployer);
        address pauser = vm.envOr("PAUSER_ADMIN", deployer);
        address configuredUsdc = vm.envOr("USDC_ADDRESS", address(0));
        address configuredSequencer = vm.envOr("SEQUENCER_UPTIME_FEED_ADDRESS", address(0));
        bool deployMocks = vm.envOr("DEPLOY_TESTNET_MOCKS", true);

        vm.startBroadcast(deployerKey);

        // 1. Lending asset (USDC) & Sequencer Uptime Feed
        if (configuredUsdc != address(0)) {
            deployed.usdc = configuredUsdc;
        } else {
            require(deployMocks, "USDC_ADDRESS required when DEPLOY_TESTNET_MOCKS=false");
            MockUSDC mockUsdc = new MockUSDC(governance);
            deployed.usdc = address(mockUsdc);
        }

        if (configuredSequencer != address(0)) {
            deployed.sequencerFeed = configuredSequencer;
        } else if (deployMocks) {
            MockSequencerUptimeFeed mockSeq = new MockSequencerUptimeFeed(governance);
            deployed.sequencerFeed = address(mockSeq);
        }

        // 2. Core Protocol Contracts
        InterestRateModel rateModel = new InterestRateModel(
            0.02e27, // 2% Base APR
            0.80e27, // 80% Optimal Utilization
            0.08e27, // 8% Slope 1 -> 10% APR at kink
            0.36e27 // 36% Slope 2 -> 46% APR at 100% U
        );
        deployed.interestRateModel = address(rateModel);

        OracleAdapter oracleAdapter = new OracleAdapter(
            marketAdmin,
            pauser,
            deployed.sequencerFeed,
            SEQUENCER_GRACE_PERIOD
        );
        deployed.oracleAdapter = address(oracleAdapter);

        MarketRegistry registry = new MarketRegistry(marketAdmin, pauser, governance);
        deployed.marketRegistry = address(registry);

        ProtocolReserve protocolReserve = new ProtocolReserve(deployed.usdc, governance, 1 days, 0);
        deployed.protocolReserve = address(protocolReserve);

        CollateralVault collateralVault = new CollateralVault(address(registry), governance);
        deployed.collateralVault = address(collateralVault);

        PositionManager positionManager = new PositionManager(
            address(registry), address(oracleAdapter), address(collateralVault), governance
        );
        deployed.positionManager = address(positionManager);

        LiquidationEngine liquidationEngine = new LiquidationEngine(
            address(registry), address(oracleAdapter), address(collateralVault), address(positionManager)
        );
        deployed.liquidationEngine = address(liquidationEngine);

        // Wire cross-contract roles (when deployer holds governance role on testnet)
        if (governance == deployer) {
            collateralVault.grantRole(collateralVault.POSITION_MANAGER_ROLE(), address(positionManager));
            positionManager.grantRole(positionManager.LIQUIDATION_ENGINE_ROLE(), address(liquidationEngine));
        }

        // 3. Clearly Labeled Base Sepolia Mock B20 Assets, Feeds & Markets
        if (deployMocks) {
            MockB20Token mAAPL = new MockB20Token("Mock B20 Apple (Test Asset - Not a Real Stock)", "mAAPL", governance);
            MockB20Token mNVDA = new MockB20Token("Mock B20 NVIDIA (Test Asset - Not a Real Stock)", "mNVDA", governance);
            deployed.mAAPL = address(mAAPL);
            deployed.mNVDA = address(mNVDA);

            MockV3Aggregator aaplFeed = new MockV3Aggregator(8, "Mock B20 mAAPL / USD (Testnet)", 200e8, governance);
            MockV3Aggregator nvdaFeed = new MockV3Aggregator(8, "Mock B20 mNVDA / USD (Testnet)", 120e8, governance);
            deployed.aaplFeed = address(aaplFeed);
            deployed.nvdaFeed = address(nvdaFeed);

            (LendingPool aaplPool, SupplyVault aaplVault) = _createPoolAndVault(
                MARKET_AAPL,
                deployed.usdc,
                address(registry),
                address(rateModel),
                address(protocolReserve),
                address(positionManager),
                governance,
                deployer,
                "Merged mAAPL USDC Vault (Testnet)",
                "mUSDC-AAPL"
            );
            deployed.aaplPool = address(aaplPool);
            deployed.aaplVault = address(aaplVault);

            (LendingPool nvdaPool, SupplyVault nvdaVault) = _createPoolAndVault(
                MARKET_NVDA,
                deployed.usdc,
                address(registry),
                address(rateModel),
                address(protocolReserve),
                address(positionManager),
                governance,
                deployer,
                "Merged mNVDA USDC Vault (Testnet)",
                "mUSDC-NVDA"
            );
            deployed.nvdaPool = address(nvdaPool);
            deployed.nvdaVault = address(nvdaVault);

            (LendingPool portfolioPool, SupplyVault portfolioVault) = _createPoolAndVault(
                MARKET_PORTFOLIO,
                deployed.usdc,
                address(registry),
                address(rateModel),
                address(protocolReserve),
                address(positionManager),
                governance,
                deployer,
                "Merged B20 Portfolio USDC Vault (Testnet)",
                "mUSDC-PORT"
            );
            deployed.portfolioPool = address(portfolioPool);
            deployed.portfolioVault = address(portfolioVault);

            if (marketAdmin == deployer) {
                oracleAdapter.configureFeed(
                    address(mAAPL), address(aaplFeed), 8, ORACLE_MAX_AGE, keccak256("MOCK_CHAINLINK_B20_AAPL"), true, true
                );
                oracleAdapter.configureFeed(
                    address(mNVDA), address(nvdaFeed), 8, ORACLE_MAX_AGE, keccak256("MOCK_CHAINLINK_B20_NVDA"), true, true
                );

                registry.allowlistAsset(
                    address(mAAPL), true, 5_500, 7_000, 500, 6_000, 0, "Base Sepolia Mock B20 (Test asset - not a real stock)"
                );
                registry.allowlistAsset(
                    address(mNVDA), true, 5_000, 6_500, 500, 6_000, 0, "Base Sepolia Mock B20 (Test asset - not a real stock)"
                );

                registry.registerMarket(
                    MARKET_AAPL,
                    IMarketRegistry.MarketType.ISOLATED,
                    address(aaplPool),
                    address(aaplVault),
                    address(mAAPL),
                    1_000_000e6,
                    800_000e6,
                    CLOSE_FACTOR_BPS
                );
                registry.registerMarket(
                    MARKET_NVDA,
                    IMarketRegistry.MarketType.ISOLATED,
                    address(nvdaPool),
                    address(nvdaVault),
                    address(mNVDA),
                    1_000_000e6,
                    800_000e6,
                    CLOSE_FACTOR_BPS
                );
                registry.registerMarket(
                    MARKET_PORTFOLIO,
                    IMarketRegistry.MarketType.PORTFOLIO,
                    address(portfolioPool),
                    address(portfolioVault),
                    address(0),
                    2_000_000e6,
                    1_500_000e6,
                    CLOSE_FACTOR_BPS
                );
                registry.addPortfolioAsset(MARKET_PORTFOLIO, address(mAAPL));
                registry.addPortfolioAsset(MARKET_PORTFOLIO, address(mNVDA));
            }
        }

        vm.stopBroadcast();

        bool writeConfig = vm.envOr("WRITE_CONFIG", false);
        if (writeConfig && block.chainid == BASE_SEPOLIA_CHAIN_ID) {
            _writeBaseSepoliaConfig(deployed, deployMocks);
        }

        console2.log("=== Merged Base Sepolia Testnet Deployment ===");
        console2.log("Chain ID:          ", block.chainid);
        console2.log("USDC:              ", deployed.usdc);
        console2.log("SequencerFeed:     ", deployed.sequencerFeed);
        console2.log("InterestRateModel: ", deployed.interestRateModel);
        console2.log("OracleAdapter:     ", deployed.oracleAdapter);
        console2.log("MarketRegistry:    ", deployed.marketRegistry);
        console2.log("ProtocolReserve:   ", deployed.protocolReserve);
        console2.log("CollateralVault:   ", deployed.collateralVault);
        console2.log("PositionManager:   ", deployed.positionManager);
        console2.log("LiquidationEngine: ", deployed.liquidationEngine);
        if (deployMocks) {
            console2.log("MockB20 mAAPL:     ", deployed.mAAPL);
            console2.log("MockB20 mNVDA:     ", deployed.mNVDA);
            console2.log("AAPL Pool / Vault: ", deployed.aaplPool, deployed.aaplVault);
            console2.log("NVDA Pool / Vault: ", deployed.nvdaPool, deployed.nvdaVault);
            console2.log("Port Pool / Vault: ", deployed.portfolioPool, deployed.portfolioVault);
        }
    }

    function _createPoolAndVault(
        bytes32 marketId,
        address usdcAddr,
        address registryAddr,
        address rateModelAddr,
        address reserveAddr,
        address positionManagerAddr,
        address governance,
        address deployer,
        string memory vaultName,
        string memory vaultSymbol
    ) internal returns (LendingPool pool, SupplyVault vault) {
        pool = new LendingPool(
            marketId, usdcAddr, registryAddr, rateModelAddr, reserveAddr, RESERVE_FACTOR_BPS, governance
        );
        vault = new SupplyVault(IERC20(usdcAddr), address(pool), registryAddr, marketId, vaultName, vaultSymbol);

        if (governance == deployer) {
            pool.setSupplyVault(address(vault));
            pool.grantRole(pool.POSITION_MANAGER_ROLE(), positionManagerAddr);
            ProtocolReserve(reserveAddr).grantRole(ProtocolReserve(reserveAddr).POOL_ROLE(), address(pool));
        }
    }

    function _writeBaseSepoliaConfig(DeployedAddresses memory d, bool deployMocks) internal {
        string memory root = "root";
        vm.serializeUint(root, "chainId", block.chainid);
        vm.serializeString(root, "network", "base-sepolia");
        vm.serializeString(root, "explorerUrl", "https://sepolia.basescan.org");
        vm.serializeString(root, "posture", "testnet-prototype-unaudited");
        vm.serializeString(
            root,
            "notice",
            "Deployed on Base Sepolia testnet only. Mock B20 assets are test assets - not real stocks."
        );

        string memory c = "contracts";
        vm.serializeAddress(c, "marketRegistry", d.marketRegistry);
        vm.serializeAddress(c, "oracleAdapter", d.oracleAdapter);
        vm.serializeAddress(c, "interestRateModel", d.interestRateModel);
        vm.serializeAddress(c, "collateralVault", d.collateralVault);
        vm.serializeAddress(c, "positionManager", d.positionManager);
        vm.serializeAddress(c, "liquidationEngine", d.liquidationEngine);
        vm.serializeAddress(c, "protocolReserve", d.protocolReserve);
        vm.serializeAddress(c, "sequencerFeed", d.sequencerFeed);
        string memory contractsJson = vm.serializeAddress(c, "usdc", d.usdc);
        vm.serializeString(root, "contracts", contractsJson);

        if (deployMocks) {
            string memory m = "mockMarkets";
            vm.serializeAddress(m, "mAAPL", d.mAAPL);
            vm.serializeAddress(m, "mNVDA", d.mNVDA);
            vm.serializeAddress(m, "aaplFeed", d.aaplFeed);
            vm.serializeAddress(m, "nvdaFeed", d.nvdaFeed);
            vm.serializeAddress(m, "aaplPool", d.aaplPool);
            vm.serializeAddress(m, "aaplVault", d.aaplVault);
            vm.serializeAddress(m, "nvdaPool", d.nvdaPool);
            vm.serializeAddress(m, "nvdaVault", d.nvdaVault);
            vm.serializeAddress(m, "portfolioPool", d.portfolioPool);
            string memory marketsJson = vm.serializeAddress(m, "portfolioVault", d.portfolioVault);
            string memory finalJson = vm.serializeString(root, "mockMarkets", marketsJson);
            vm.writeJson(finalJson, "../config/base-sepolia.json");
        } else {
            string memory finalJson = vm.serializeBool(root, "deployMocks", false);
            vm.writeJson(finalJson, "../config/base-sepolia.json");
        }
    }
}
