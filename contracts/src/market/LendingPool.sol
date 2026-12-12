// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IInterestRateModel} from "../interfaces/IInterestRateModel.sol";
import {ILendingPool} from "../interfaces/ILendingPool.sol";
import {IMarketRegistry} from "../interfaces/IMarketRegistry.sol";
import {IProtocolReserve} from "../interfaces/IProtocolReserve.sol";
import {MergedMath} from "../libraries/MergedMath.sol";

/// @title LendingPool
/// @notice Per-market USDC liquidity pool with cumulative borrow index, utilization rates,
///         free-liquidity bounds, and protocol reserve accounting.
/// @dev Every state-changing operation accrues interest first (Invariant #20).
contract LendingPool is ILendingPool, AccessControl, ReentrancyGuard {
    using SafeERC20 for IERC20;
    using MergedMath for uint256;

    bytes32 public constant POSITION_MANAGER_ROLE = keccak256("POSITION_MANAGER_ROLE");
    bytes32 public constant VAULT_ROLE = keccak256("VAULT_ROLE");
    bytes32 public constant GOVERNANCE_ROLE = keccak256("GOVERNANCE_ROLE");

    uint16 public constant MAX_RESERVE_FACTOR_BPS = 5_000; // 50% max sanity bound

    bytes32 public immutable override marketId;
    address public immutable override asset; // USDC
    IMarketRegistry public immutable marketRegistry;
    IInterestRateModel public immutable interestRateModel;
    IProtocolReserve public immutable protocolReserve;

    address public override supplyVault;
    uint16 public override reserveFactorBps;

    uint256 public override totalCash;
    uint256 public override totalBorrows;
    uint256 public override totalScaledBorrows;
    uint256 public override totalReserves;
    uint256 public override borrowIndexRay;
    uint256 public override lastAccrualTimestamp;

    // Cumulative accounting counters for transparent invariant auditing
    uint256 public cumulativeInterestAccrued;
    uint256 public cumulativeReserveAccrued;
    uint256 public cumulativeSupplierInterestAccrued;

    error ZeroAddress();
    error ZeroAmount();
    error InvalidReserveFactor();
    error VaultAlreadySet();
    error InsufficientLiquidity();
    error BorrowCapExceeded();
    error SupplyCapExceeded();
    error TransferAmountMismatch();

    constructor(
        bytes32 _marketId,
        address _asset,
        address _marketRegistry,
        address _interestRateModel,
        address _protocolReserve,
        uint16 _reserveFactorBps,
        address governance
    ) {
        if (
            _asset == address(0) || _marketRegistry == address(0) || _interestRateModel == address(0)
                || _protocolReserve == address(0) || governance == address(0)
        ) {
            revert ZeroAddress();
        }
        if (_reserveFactorBps > MAX_RESERVE_FACTOR_BPS) revert InvalidReserveFactor();

        marketId = _marketId;
        asset = _asset;
        marketRegistry = IMarketRegistry(_marketRegistry);
        interestRateModel = IInterestRateModel(_interestRateModel);
        protocolReserve = IProtocolReserve(_protocolReserve);
        reserveFactorBps = _reserveFactorBps;

        borrowIndexRay = MergedMath.RAY;
        lastAccrualTimestamp = block.timestamp;

        _grantRole(DEFAULT_ADMIN_ROLE, governance);
        _grantRole(GOVERNANCE_ROLE, governance);
    }

    function setSupplyVault(address _supplyVault) external onlyRole(GOVERNANCE_ROLE) {
        if (_supplyVault == address(0)) revert ZeroAddress();
        if (supplyVault != address(0)) revert VaultAlreadySet();
        supplyVault = _supplyVault;
        _grantRole(VAULT_ROLE, _supplyVault);
    }

    function setReserveFactorBps(uint16 newReserveFactorBps) external onlyRole(GOVERNANCE_ROLE) {
        if (newReserveFactorBps > MAX_RESERVE_FACTOR_BPS) revert InvalidReserveFactor();
        accrueInterest();
        reserveFactorBps = newReserveFactorBps;
    }

    /// @inheritdoc ILendingPool
    function accrueInterest() public override returns (uint256 newBorrowIndexRay) {
        uint256 elapsed = block.timestamp - lastAccrualTimestamp;
        if (elapsed == 0) {
            return borrowIndexRay;
        }

        if (totalBorrows == 0) {
            lastAccrualTimestamp = block.timestamp;
            return borrowIndexRay;
        }

        (uint256 interestAccrued, uint256 reserveAccrued, uint256 nextIndex) = _computeAccrual(elapsed);

        borrowIndexRay = nextIndex;
        totalBorrows += interestAccrued;
        totalReserves += reserveAccrued;
        lastAccrualTimestamp = block.timestamp;

        cumulativeInterestAccrued += interestAccrued;
        cumulativeReserveAccrued += reserveAccrued;
        cumulativeSupplierInterestAccrued += (interestAccrued - reserveAccrued);

        emit InterestAccrued(marketId, interestAccrued, reserveAccrued, nextIndex, totalBorrows);
        if (reserveAccrued > 0) {
            emit ReserveAccrued(marketId, reserveAccrued, totalReserves);
        }

        return nextIndex;
    }

    /// @inheritdoc ILendingPool
    function previewBorrowIndexRay() public view override returns (uint256) {
        uint256 elapsed = block.timestamp - lastAccrualTimestamp;
        if (elapsed == 0 || totalBorrows == 0) return borrowIndexRay;
        (,, uint256 nextIndex) = _computeAccrual(elapsed);
        return nextIndex;
    }

    /// @inheritdoc ILendingPool
    function previewTotalBorrows() public view override returns (uint256) {
        uint256 elapsed = block.timestamp - lastAccrualTimestamp;
        if (elapsed == 0 || totalBorrows == 0) return totalBorrows;
        (uint256 interestAccrued,,) = _computeAccrual(elapsed);
        return totalBorrows + interestAccrued;
    }

    /// @inheritdoc ILendingPool
    function previewTotalReserves() public view override returns (uint256) {
        uint256 elapsed = block.timestamp - lastAccrualTimestamp;
        if (elapsed == 0 || totalBorrows == 0) return totalReserves;
        (, uint256 reserveAccrued,) = _computeAccrual(elapsed);
        return totalReserves + reserveAccrued;
    }

    /// @inheritdoc ILendingPool
    function totalSupplierAssets() public view override returns (uint256) {
        uint256 gross = totalCash + previewTotalBorrows();
        uint256 reserves = previewTotalReserves();
        return gross > reserves ? gross - reserves : 0;
    }

    /// @inheritdoc ILendingPool
    function availableLiquidity() public view override returns (uint256) {
        uint256 reserves = previewTotalReserves();
        return totalCash > reserves ? totalCash - reserves : 0;
    }

    /// @inheritdoc ILendingPool
    function utilizationRay() public view override returns (uint256) {
        return interestRateModel.getUtilization(totalCash, previewTotalBorrows(), previewTotalReserves());
    }

    /// @inheritdoc ILendingPool
    function borrowRatePerYearRay() external view override returns (uint256) {
        return interestRateModel.getBorrowRatePerYear(utilizationRay());
    }

    /// @inheritdoc ILendingPool
    function supplyRatePerYearRay() external view override returns (uint256) {
        return interestRateModel.getSupplyRatePerYear(utilizationRay(), reserveFactorBps);
    }

    /// @inheritdoc ILendingPool
    function onVaultDeposit(address from, uint256 assets) external override onlyRole(VAULT_ROLE) nonReentrant {
        if (assets == 0) revert ZeroAmount();
        accrueInterest();

        IMarketRegistry.MarketConfig memory m = marketRegistry.getMarketConfig(marketId);
        if (m.active && totalSupplierAssets() + assets > m.supplyCap) {
            revert SupplyCapExceeded();
        }

        uint256 balanceBefore = IERC20(asset).balanceOf(address(this));
        IERC20(asset).safeTransferFrom(from, address(this), assets);
        uint256 balanceAfter = IERC20(asset).balanceOf(address(this));
        if (balanceAfter < balanceBefore || balanceAfter - balanceBefore != assets) {
            revert TransferAmountMismatch();
        }

        totalCash += assets;
        emit Supply(from, supplyVault, assets);
    }

    /// @inheritdoc ILendingPool
    function onVaultWithdraw(address to, uint256 assets) external override onlyRole(VAULT_ROLE) nonReentrant {
        if (assets == 0) revert ZeroAmount();
        accrueInterest();

        uint256 freeLiquidity = availableLiquidity();
        if (assets > freeLiquidity) revert InsufficientLiquidity();

        totalCash -= assets;
        IERC20(asset).safeTransfer(to, assets);
        emit Withdraw(supplyVault, to, assets);
    }

    /// @inheritdoc ILendingPool
    function executeBorrow(address borrower, uint256 assets)
        external
        override
        onlyRole(POSITION_MANAGER_ROLE)
        nonReentrant
        returns (uint256 scaledDebtAdded)
    {
        if (assets == 0) revert ZeroAmount();
        accrueInterest();

        uint256 freeLiquidity = availableLiquidity();
        if (assets > freeLiquidity) revert InsufficientLiquidity();

        IMarketRegistry.MarketConfig memory m = marketRegistry.getMarketConfig(marketId);
        if (totalBorrows + assets > m.borrowCap) revert BorrowCapExceeded();

        // Round UP borrower scaled debt so borrowers are never undercharged
        scaledDebtAdded = assets.rayDivUp(borrowIndexRay);

        totalCash -= assets;
        totalBorrows += assets;
        totalScaledBorrows += scaledDebtAdded;

        IERC20(asset).safeTransfer(borrower, assets);
        emit Borrow(marketId, borrower, assets, scaledDebtAdded);
    }

    /// @inheritdoc ILendingPool
    function executeRepay(address payer, address borrower, uint256 assets, uint256 borrowerScaledDebt)
        external
        override
        onlyRole(POSITION_MANAGER_ROLE)
        nonReentrant
        returns (uint256 actualRepaid, uint256 scaledDebtBurned)
    {
        if (assets == 0) revert ZeroAmount();
        accrueInterest();

        if (borrowerScaledDebt == 0) {
            return (0, 0);
        }

        // Exact borrower debt rounded UP to prevent dust underpayment
        uint256 borrowerDebt = borrowerScaledDebt.rayMulUp(borrowIndexRay);

        if (assets >= borrowerDebt) {
            // Full repayment: burn exact scaled debt so residual debt is strictly zero
            actualRepaid = borrowerDebt;
            scaledDebtBurned = borrowerScaledDebt;
        } else {
            // Partial repayment: round DOWN burned scaled debt so protocol never over-credits repayment
            actualRepaid = assets;
            scaledDebtBurned = actualRepaid.rayDivDown(borrowIndexRay);
            if (scaledDebtBurned > borrowerScaledDebt) {
                scaledDebtBurned = borrowerScaledDebt;
            }
        }

        uint256 balanceBefore = IERC20(asset).balanceOf(address(this));
        IERC20(asset).safeTransferFrom(payer, address(this), actualRepaid);
        uint256 balanceAfter = IERC20(asset).balanceOf(address(this));
        if (balanceAfter < balanceBefore || balanceAfter - balanceBefore != actualRepaid) {
            revert TransferAmountMismatch();
        }

        totalCash += actualRepaid;
        totalScaledBorrows -= scaledDebtBurned;

        if (totalScaledBorrows == 0) {
            totalBorrows = 0;
        } else if (actualRepaid >= totalBorrows) {
            totalBorrows = 0;
        } else {
            totalBorrows -= actualRepaid;
        }

        emit Repay(marketId, payer, borrower, actualRepaid, scaledDebtBurned);
    }

    /// @inheritdoc ILendingPool
    function sweepReserves() external override nonReentrant returns (uint256 swept) {
        accrueInterest();
        swept = totalReserves <= totalCash ? totalReserves : totalCash;
        if (swept == 0) return 0;

        totalCash -= swept;
        totalReserves -= swept;

        IERC20(asset).safeTransfer(address(protocolReserve), swept);
        protocolReserve.notifyReserveTransfer(marketId, swept);
        emit ReserveTransferred(marketId, address(protocolReserve), swept);
    }

    function _computeAccrual(uint256 elapsed)
        internal
        view
        returns (uint256 interestAccrued, uint256 reserveAccrued, uint256 nextIndex)
    {
        uint256 util = interestRateModel.getUtilization(totalCash, totalBorrows, totalReserves);
        uint256 ratePerSecond = interestRateModel.getBorrowRatePerSecond(util);
        uint256 interestFactorRay = ratePerSecond * elapsed;

        // Round UP interest accrued and borrow index for protocol solvency
        interestAccrued = totalBorrows.rayMulUp(interestFactorRay);
        nextIndex = borrowIndexRay + borrowIndexRay.rayMulUp(interestFactorRay);
        // Reserve share rounded DOWN so reserveShare + supplierShare == interestAccrued exactly
        reserveAccrued = interestAccrued.bpsMulDown(reserveFactorBps);
    }
}
