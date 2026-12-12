// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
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
import {MergedMath} from "../src/libraries/MergedMath.sol";

abstract contract BaseTest is Test {
    address internal governance = makeAddr("governance");
    address internal marketAdmin = makeAddr("marketAdmin");
    address internal pauser = makeAddr("pauser");
    address internal supplier1 = makeAddr("supplier1");
    address internal supplier2 = makeAddr("supplier2");
    address internal borrower1 = makeAddr("borrower1");
    address internal borrower2 = makeAddr("borrower2");
    address internal liquidator = makeAddr("liquidator");

    bytes32 internal constant MARKET_AAPL = keccak256("MERGED_ISOLATED_mAAPL_USDC");
    bytes32 internal constant MARKET_NVDA = keccak256("MERGED_ISOLATED_mNVDA_USDC");
    bytes32 internal constant MARKET_PORTFOLIO = keccak256("MERGED_PORTFOLIO_B20_USDC");

    uint256 internal constant SEQUENCER_GRACE = 3600;
    uint256 internal constant ORACLE_MAX_AGE = 3600;
    uint16 internal constant RESERVE_FACTOR_BPS = 1_000; // 10%
    uint16 internal constant CLOSE_FACTOR_BPS = 5_000; // 50%

    MockUSDC internal usdc;
    MockB20Token internal mAAPL;
    MockB20Token internal mNVDA;
    MockB20Token internal fakeAAPL; // Counterfeit token reusing same symbol

    MockV3Aggregator internal aaplFeed;
    MockV3Aggregator internal nvdaFeed;
    MockSequencerUptimeFeed internal sequencerFeed;

    InterestRateModel internal rateModel;
    OracleAdapter internal oracleAdapter;
    MarketRegistry internal registry;
    ProtocolReserve internal protocolReserve;
    CollateralVault internal collateralVault;
    PositionManager internal positionManager;
    LiquidationEngine internal liquidationEngine;

    LendingPool internal aaplPool;
    SupplyVault internal aaplVault;

    LendingPool internal nvdaPool;
    SupplyVault internal nvdaVault;

    LendingPool internal portfolioPool;
    SupplyVault internal portfolioVault;

    function setUp() public virtual {
        vm.warp(1_760_000_000);

        usdc = new MockUSDC(governance);
        mAAPL = new MockB20Token("Mock B20 Apple (Test Asset)", "mAAPL", governance);
        mNVDA = new MockB20Token("Mock B20 NVIDIA (Test Asset)", "mNVDA", governance);
        fakeAAPL = new MockB20Token("Counterfeit Apple", "mAAPL", governance);

        // Chainlink-style 8-decimal prices: mAAPL = $200, mNVDA = $120
        aaplFeed = new MockV3Aggregator(8, "Mock B20 mAAPL / USD", 200e8, governance);
        nvdaFeed = new MockV3Aggregator(8, "Mock B20 mNVDA / USD", 120e8, governance);
        sequencerFeed = new MockSequencerUptimeFeed(governance);

        // Blueprint simulation defaults: 2% base, 80% optimal U, 8% slope1, 36% slope2
        rateModel = new InterestRateModel(0.02e27, 0.80e27, 0.08e27, 0.36e27);
        oracleAdapter = new OracleAdapter(marketAdmin, pauser, address(sequencerFeed), SEQUENCER_GRACE);
        registry = new MarketRegistry(marketAdmin, pauser, governance);
        protocolReserve = new ProtocolReserve(address(usdc), governance, 1 days, 0);
        collateralVault = new CollateralVault(address(registry), governance);
        positionManager =
            new PositionManager(address(registry), address(oracleAdapter), address(collateralVault), governance);
        liquidationEngine = new LiquidationEngine(
            address(registry), address(oracleAdapter), address(collateralVault), address(positionManager)
        );

        // Deploy isolated & unified pools + ERC-4626 vaults
        (aaplPool, aaplVault) = _deployMarketPoolAndVault(MARKET_AAPL, "Merged mAAPL USDC Vault", "mUSDC-AAPL");
        (nvdaPool, nvdaVault) = _deployMarketPoolAndVault(MARKET_NVDA, "Merged mNVDA USDC Vault", "mUSDC-NVDA");
        (portfolioPool, portfolioVault) =
            _deployMarketPoolAndVault(MARKET_PORTFOLIO, "Merged B20 Portfolio USDC Vault", "mUSDC-PORT");

        // Wire roles cleanly
        vm.startPrank(governance);
        collateralVault.grantRole(collateralVault.POSITION_MANAGER_ROLE(), address(positionManager));
        positionManager.grantRole(positionManager.LIQUIDATION_ENGINE_ROLE(), address(liquidationEngine));
        vm.stopPrank();

        // Configure oracles:
        // - mAAPL simulates Chainlink Coinbase B20 total-return feed (priceIncludesMultiplier = true)
        // - mNVDA simulates underlying equity price feed (priceIncludesMultiplier = false)
        vm.startPrank(marketAdmin);
        oracleAdapter.configureFeed(
            address(mAAPL), address(aaplFeed), 8, ORACLE_MAX_AGE, keccak256("MOCK_CHAINLINK_B20_AAPL"), true, true
        );
        oracleAdapter.configureFeed(
            address(mNVDA), address(nvdaFeed), 8, ORACLE_MAX_AGE, keccak256("MOCK_UNDERLYING_NVDA"), false, true
        );

        // Allowlist B20 assets strictly by verified contract address
        registry.allowlistAsset(
            address(mAAPL),
            true,
            5_500, // 55% Max LTV
            7_000, // 70% Liquidation threshold
            500, // 5% Liquidation bonus
            6_000, // 60% Portfolio concentration cap
            0, // 0% Volatility haircut
            "Testnet Mock Issuer (Not a real stock)"
        );
        registry.allowlistAsset(
            address(mNVDA),
            true,
            5_000, // 50% Max LTV
            6_500, // 65% Liquidation threshold
            500, // 5% Liquidation bonus
            6_000, // 60% Portfolio concentration cap
            0,
            "Testnet Mock Issuer (Not a real stock)"
        );

        // Register isolated markets & unified portfolio market
        registry.registerMarket(
            MARKET_AAPL,
            IMarketRegistry.MarketType.ISOLATED,
            address(aaplPool),
            address(aaplVault),
            address(mAAPL),
            1_000_000e6, // 1M USDC supply cap
            800_000e6, // 800k USDC borrow cap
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
        vm.stopPrank();

        // Fund test actors
        vm.startPrank(governance);
        usdc.mint(supplier1, 500_000e6);
        usdc.mint(supplier2, 500_000e6);
        usdc.mint(borrower1, 50_000e6);
        usdc.mint(borrower2, 50_000e6);
        usdc.mint(liquidator, 500_000e6);

        mAAPL.mint(borrower1, 1_000e18);
        mAAPL.mint(borrower2, 1_000e18);
        mNVDA.mint(borrower1, 1_000e18);
        mNVDA.mint(borrower2, 1_000e18);
        fakeAAPL.mint(borrower1, 1_000e18);
        vm.stopPrank();
    }

    function _deployMarketPoolAndVault(bytes32 marketId, string memory vaultName, string memory vaultSymbol)
        internal
        returns (LendingPool pool, SupplyVault vault)
    {
        pool = new LendingPool(
            marketId,
            address(usdc),
            address(registry),
            address(rateModel),
            address(protocolReserve),
            RESERVE_FACTOR_BPS,
            governance
        );
        vault = new SupplyVault(IERC20(address(usdc)), address(pool), address(registry), marketId, vaultName, vaultSymbol);

        vm.startPrank(governance);
        pool.setSupplyVault(address(vault));
        pool.grantRole(pool.POSITION_MANAGER_ROLE(), address(positionManager));
        protocolReserve.grantRole(protocolReserve.POOL_ROLE(), address(pool));
        vm.stopPrank();
    }

    function _supply(SupplyVault vault, address supplier, uint256 amount) internal returns (uint256 shares) {
        vm.startPrank(supplier);
        usdc.approve(address(vault.pool()), amount);
        shares = vault.deposit(amount, supplier);
        vm.stopPrank();
    }

    function _depositCollateral(bytes32 marketId, address user, address token, uint256 amount) internal {
        vm.startPrank(user);
        IERC20(token).approve(address(collateralVault), amount);
        positionManager.depositCollateral(marketId, token, amount);
        vm.stopPrank();
    }
}
