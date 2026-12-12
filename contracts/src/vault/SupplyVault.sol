// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ERC4626} from "@openzeppelin/contracts/token/ERC20/extensions/ERC4626.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {ILendingPool} from "../interfaces/ILendingPool.sol";
import {IMarketRegistry} from "../interfaces/IMarketRegistry.sol";

/// @title SupplyVault
/// @notice ERC-4626-compatible supplier vault backed strictly by realized LendingPool assets.
/// @dev Suppliers earn yield solely from realized borrower interest (never minted out of thin air).
///      Withdrawals are strictly capped by pool free liquidity.
contract SupplyVault is ERC4626, ReentrancyGuard {
    ILendingPool public immutable pool;
    IMarketRegistry public immutable marketRegistry;
    bytes32 public immutable marketId;

    error ZeroAddress();

    constructor(
        IERC20 asset_,
        address _pool,
        address _marketRegistry,
        bytes32 _marketId,
        string memory name_,
        string memory symbol_
    ) ERC20(name_, symbol_) ERC4626(asset_) {
        if (_pool == address(0) || _marketRegistry == address(0)) revert ZeroAddress();
        pool = ILendingPool(_pool);
        marketRegistry = IMarketRegistry(_marketRegistry);
        marketId = _marketId;
    }

    /// @notice Total underlying USDC claimable by all vault shareholders (cash + accrued borrows - reserves).
    function totalAssets() public view override returns (uint256) {
        return pool.totalSupplierAssets();
    }

    /// @notice Respects the market's configured supply cap.
    function maxDeposit(address) public view override returns (uint256) {
        IMarketRegistry.MarketConfig memory m = marketRegistry.getMarketConfig(marketId);
        if (!m.active) return 0;
        uint256 current = totalAssets();
        if (current >= m.supplyCap) return 0;
        return m.supplyCap - current;
    }

    function maxMint(address receiver) public view override returns (uint256) {
        uint256 maxAssets = maxDeposit(receiver);
        if (maxAssets == 0) return 0;
        return _convertToShares(maxAssets, Math.Rounding.Floor);
    }

    /// @notice Bounded strictly by both shareholder balance and available unborrowed pool liquidity.
    function maxWithdraw(address owner) public view override returns (uint256) {
        uint256 ownerAssets = _convertToAssets(balanceOf(owner), Math.Rounding.Floor);
        uint256 freeLiquidity = pool.availableLiquidity();
        return ownerAssets < freeLiquidity ? ownerAssets : freeLiquidity;
    }

    /// @notice Bounded strictly by both shareholder shares and available unborrowed pool liquidity.
    function maxRedeem(address owner) public view override returns (uint256) {
        uint256 ownerShares = balanceOf(owner);
        uint256 freeLiquidity = pool.availableLiquidity();
        uint256 maxSharesFromLiquidity = _convertToShares(freeLiquidity, Math.Rounding.Floor);
        return ownerShares < maxSharesFromLiquidity ? ownerShares : maxSharesFromLiquidity;
    }

    function deposit(uint256 assets, address receiver) public override nonReentrant returns (uint256) {
        return super.deposit(assets, receiver);
    }

    function mint(uint256 shares, address receiver) public override nonReentrant returns (uint256) {
        return super.mint(shares, receiver);
    }

    function withdraw(uint256 assets, address receiver, address owner) public override nonReentrant returns (uint256) {
        return super.withdraw(assets, receiver, owner);
    }

    function redeem(uint256 shares, address receiver, address owner) public override nonReentrant returns (uint256) {
        return super.redeem(shares, receiver, owner);
    }

    /// @dev Routes deposit directly into LendingPool after interest accrual.
    function _deposit(address caller, address receiver, uint256 assets, uint256 shares) internal override {
        pool.onVaultDeposit(caller, assets);
        _mint(receiver, shares);
        emit Deposit(caller, receiver, assets, shares);
    }

    /// @dev Burns shares and routes withdrawal from LendingPool's free liquidity.
    function _withdraw(address caller, address receiver, address owner, uint256 assets, uint256 shares)
        internal
        override
    {
        if (caller != owner) {
            _spendAllowance(owner, caller, shares);
        }
        _burn(owner, shares);
        pool.onVaultWithdraw(receiver, assets);
        emit Withdraw(caller, receiver, owner, assets, shares);
    }
}
