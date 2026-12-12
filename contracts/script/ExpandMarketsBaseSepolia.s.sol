// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {OracleAdapter} from "../src/oracle/OracleAdapter.sol";
import {MarketRegistry} from "../src/registry/MarketRegistry.sol";
import {IMarketRegistry} from "../src/interfaces/IMarketRegistry.sol";
import {ProtocolReserve} from "../src/reserve/ProtocolReserve.sol";
import {LendingPool} from "../src/market/LendingPool.sol";
import {SupplyVault} from "../src/vault/SupplyVault.sol";
import {MockUSDC} from "../src/mocks/MockUSDC.sol";
import {MockB20Token} from "../src/mocks/MockB20Token.sol";
import {MockV3Aggregator} from "../src/mocks/MockV3Aggregator.sol";
import {MergedTestnetFaucet} from "../src/mocks/MergedTestnetFaucet.sol";

/// @notice Expands live Base Sepolia deployment with mMSFT, mAMZN, mTSLA, and mGOOGL isolated markets,
///         registers all 4 into the Unified Portfolio Pool, seeds $25,000 mUSDC per new vault,
///         and deploys a unified 6-stock + mUSDC wallet-signed MergedTestnetFaucet.
contract ExpandMarketsBaseSepolia is Script {
    // Existing live Base Sepolia core contracts
    address constant USDC = 0x694d026698354D7958C350384BB6756C77D2Bc05;
    address constant MARKET_REGISTRY = 0x1c04AB593c40A8c4d9713402b8CF2b9045931aBb;
    address constant ORACLE_ADAPTER = 0xa9D1A59583691349D9612533768Aa7951572b4B5;
    address constant RATE_MODEL = 0xEEF02E8a5fA108478979E8982e43890517AA6c9C;
    address constant PROTOCOL_RESERVE = 0x6404785812410187175e01d854426Dc612AfAb0C;
    address constant POSITION_MANAGER = 0xd641F9405Ba2eBd6041A015994c184A4484017De;
    address constant EXISTING_AAPL = 0x01F7c215b1425C581136fB3E08E2741bf03f36B3;
    address constant EXISTING_NVDA = 0xf7735e44356114F4836Cc2b5De4B29b0419A4165;

    bytes32 constant MARKET_MSFT = keccak256("MERGED_ISOLATED_mMSFT_USDC");
    bytes32 constant MARKET_AMZN = keccak256("MERGED_ISOLATED_mAMZN_USDC");
    bytes32 constant MARKET_TSLA = keccak256("MERGED_ISOLATED_mTSLA_USDC");
    bytes32 constant MARKET_GOOGL = keccak256("MERGED_ISOLATED_mGOOGL_USDC");
    bytes32 constant MARKET_PORTFOLIO = keccak256("MERGED_PORTFOLIO_B20_USDC");

    uint256 constant ORACLE_MAX_AGE = 30 days;
    uint16 constant RESERVE_FACTOR_BPS = 1_000;
    uint16 constant CLOSE_FACTOR_BPS = 5_000;
    uint256 constant SEED_LIQUIDITY_PER_MARKET = 25_000e6;

    struct StockSpec {
        bytes32 marketId;
        string name;
        string symbol;
        string feedDesc;
        bytes32 feedTag;
        int256 initialPrice8;
        uint16 ltvBps;
        uint16 liqBps;
        uint16 bonusBps;
        string vaultName;
        string vaultSymbol;
    }

    struct DeployedStock {
        address token;
        address feed;
        address pool;
        address vault;
    }

    function run() external {
        uint256 deployerKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address deployer = vm.addr(deployerKey);

        vm.startBroadcast(deployerKey);

        DeployedStock memory msft = _deployAndSeed(
            deployer,
            StockSpec({
                marketId: MARKET_MSFT,
                name: "Mock B20 Microsoft (Test Asset - Not a Real Stock)",
                symbol: "mMSFT",
                feedDesc: "Mock B20 mMSFT / USD (Testnet)",
                feedTag: keccak256("MOCK_CHAINLINK_B20_MSFT"),
                initialPrice8: 420e8,
                ltvBps: 5_500,
                liqBps: 7_000,
                bonusBps: 500,
                vaultName: "Merged mMSFT USDC Vault (Testnet)",
                vaultSymbol: "mUSDC-MSFT"
            })
        );

        DeployedStock memory amzn = _deployAndSeed(
            deployer,
            StockSpec({
                marketId: MARKET_AMZN,
                name: "Mock B20 Amazon (Test Asset - Not a Real Stock)",
                symbol: "mAMZN",
                feedDesc: "Mock B20 mAMZN / USD (Testnet)",
                feedTag: keccak256("MOCK_CHAINLINK_B20_AMZN"),
                initialPrice8: 210e8,
                ltvBps: 5_000,
                liqBps: 6_500,
                bonusBps: 500,
                vaultName: "Merged mAMZN USDC Vault (Testnet)",
                vaultSymbol: "mUSDC-AMZN"
            })
        );

        DeployedStock memory tsla = _deployAndSeed(
            deployer,
            StockSpec({
                marketId: MARKET_TSLA,
                name: "Mock B20 Tesla (Test Asset - Not a Real Stock)",
                symbol: "mTSLA",
                feedDesc: "Mock B20 mTSLA / USD (Testnet)",
                feedTag: keccak256("MOCK_CHAINLINK_B20_TSLA"),
                initialPrice8: 350e8,
                ltvBps: 4_500,
                liqBps: 6_000,
                bonusBps: 700,
                vaultName: "Merged mTSLA USDC Vault (Testnet)",
                vaultSymbol: "mUSDC-TSLA"
            })
        );

        DeployedStock memory googl = _deployAndSeed(
            deployer,
            StockSpec({
                marketId: MARKET_GOOGL,
                name: "Mock B20 Alphabet Google (Test Asset - Not a Real Stock)",
                symbol: "mGOOGL",
                feedDesc: "Mock B20 mGOOGL / USD (Testnet)",
                feedTag: keccak256("MOCK_CHAINLINK_B20_GOOGL"),
                initialPrice8: 180e8,
                ltvBps: 5_500,
                liqBps: 7_000,
                bonusBps: 500,
                vaultName: "Merged mGOOGL USDC Vault (Testnet)",
                vaultSymbol: "mUSDC-GOOGL"
            })
        );

        // Deploy unified 6-stock wallet-signed faucet and grant minting roles across all 7 tokens
        address[] memory allStocks = new address[](6);
        allStocks[0] = EXISTING_AAPL;
        allStocks[1] = EXISTING_NVDA;
        allStocks[2] = msft.token;
        allStocks[3] = amzn.token;
        allStocks[4] = tsla.token;
        allStocks[5] = googl.token;

        MergedTestnetFaucet faucet = new MergedTestnetFaucet(deployer, USDC, allStocks);
        MockUSDC(USDC).grantRole(MockUSDC(USDC).MINTER_ROLE(), address(faucet));
        for (uint256 i = 0; i < allStocks.length; ++i) {
            MockB20Token t = MockB20Token(allStocks[i]);
            t.grantRole(t.ISSUER_ADMIN_ROLE(), address(faucet));
        }

        vm.stopBroadcast();

        console2.log("=== EXPANDED BASE SEPOLIA MARKETS ===");
        console2.log("mMSFT:", msft.token);
        console2.log("msftFeed:", msft.feed);
        console2.log("msftPool:", msft.pool);
        console2.log("msftVault:", msft.vault);
        console2.log("mAMZN:", amzn.token);
        console2.log("amznFeed:", amzn.feed);
        console2.log("amznPool:", amzn.pool);
        console2.log("amznVault:", amzn.vault);
        console2.log("mTSLA:", tsla.token);
        console2.log("tslaFeed:", tsla.feed);
        console2.log("tslaPool:", tsla.pool);
        console2.log("tslaVault:", tsla.vault);
        console2.log("mGOOGL:", googl.token);
        console2.log("googlFeed:", googl.feed);
        console2.log("googlPool:", googl.pool);
        console2.log("googlVault:", googl.vault);
        console2.log("faucetV2:", address(faucet));
    }

    function _deployAndSeed(address deployer, StockSpec memory spec) internal returns (DeployedStock memory out) {
        MockB20Token token = new MockB20Token(spec.name, spec.symbol, deployer);
        MockV3Aggregator feed = new MockV3Aggregator(8, spec.feedDesc, spec.initialPrice8, deployer);

        LendingPool pool = new LendingPool(
            spec.marketId, USDC, MARKET_REGISTRY, RATE_MODEL, PROTOCOL_RESERVE, RESERVE_FACTOR_BPS, deployer
        );
        SupplyVault vault = new SupplyVault(
            IERC20(USDC), address(pool), MARKET_REGISTRY, spec.marketId, spec.vaultName, spec.vaultSymbol
        );

        pool.setSupplyVault(address(vault));
        pool.grantRole(pool.POSITION_MANAGER_ROLE(), POSITION_MANAGER);
        ProtocolReserve(PROTOCOL_RESERVE).grantRole(ProtocolReserve(PROTOCOL_RESERVE).POOL_ROLE(), address(pool));

        OracleAdapter(ORACLE_ADAPTER).configureFeed(
            address(token), address(feed), 8, ORACLE_MAX_AGE, spec.feedTag, true, true
        );

        MarketRegistry registry = MarketRegistry(MARKET_REGISTRY);
        registry.allowlistAsset(
            address(token),
            true,
            spec.ltvBps,
            spec.liqBps,
            spec.bonusBps,
            6_000,
            0,
            "Base Sepolia Mock B20 (Test asset - not a real stock)"
        );

        registry.registerMarket(
            spec.marketId,
            IMarketRegistry.MarketType.ISOLATED,
            address(pool),
            address(vault),
            address(token),
            1_000_000e6,
            800_000e6,
            CLOSE_FACTOR_BPS
        );

        // Also enable in Unified Portfolio Market
        registry.addPortfolioAsset(MARKET_PORTFOLIO, address(token));

        // Seed $25,000 mUSDC initial liquidity into each new isolated vault
        MockUSDC(USDC).mint(deployer, SEED_LIQUIDITY_PER_MARKET);
        IERC20(USDC).approve(address(pool), SEED_LIQUIDITY_PER_MARKET);
        vault.deposit(SEED_LIQUIDITY_PER_MARKET, deployer);

        out = DeployedStock({
            token: address(token),
            feed: address(feed),
            pool: address(pool),
            vault: address(vault)
        });
    }
}
