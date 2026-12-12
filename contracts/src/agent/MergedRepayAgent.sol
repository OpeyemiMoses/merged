// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IMarketRegistry} from "../interfaces/IMarketRegistry.sol";
import {ILendingPool} from "../interfaces/ILendingPool.sol";
import {IPositionManager} from "../interfaces/IPositionManager.sol";
import {MergedMath} from "../libraries/MergedMath.sol";

/// @title MergedRepayAgent
/// @notice Non-custodial, trust-minimized onchain Repayment & Health-Guard Agent for Merged.
/// @dev Borrowers keep USDC in their own wallets, grant a bounded ERC-20 allowance to this contract,
///      and either:
///        1. Configure a per-market Auto-Repay Guard Policy (permissionlessly executable whenever
///           their Health Factor drops to or below their trigger threshold), OR
///        2. Trigger instant partial, full, or target-Health-Factor repayments anytime (directly or
///           via an optional user-authorized delegate).
///      This contract holds zero tokens at rest and immediately refunds any unspent rounding dust.
contract MergedRepayAgent is ReentrancyGuard {
    using SafeERC20 for IERC20;
    using MergedMath for uint256;

    struct RepayPolicy {
        bool enabled;
        uint256 triggerHealthFactorWad; // Execute auto-repay when HF <= trigger (e.g. 1.35e18)
        uint256 targetHealthFactorWad;  // Restore HF to target (e.g. 1.85e18) when not full repay
        uint256 maxRepayPerTx;          // Max debt asset (6 dec USDC) per auto execution (0 = unlimited)
        uint256 cooldownSeconds;        // Minimum seconds between automatic executions
        bool repayFullOnTrigger;        // If true, settle 100% of debt on trigger
        uint256 lastExecutedAt;         // Last execution timestamp
        uint256 totalRepaidByAgent;     // Lifetime debt asset repaid through agent
        uint256 executionCount;         // Lifetime agent repayments executed
    }

    // Preview status codes
    uint8 public constant STATUS_ELIGIBLE = 0;
    uint8 public constant STATUS_POLICY_DISABLED = 1;
    uint8 public constant STATUS_NO_DEBT = 2;
    uint8 public constant STATUS_HEALTHY_ABOVE_TRIGGER = 3;
    uint8 public constant STATUS_COOLDOWN_ACTIVE = 4;
    uint8 public constant STATUS_INSUFFICIENT_BALANCE_OR_ALLOWANCE = 5;
    uint8 public constant STATUS_ORACLE_INVALID = 6;

    uint256 public constant MIN_TRIGGER_HF_WAD = 1.05e18;
    uint256 public constant MAX_COOLDOWN_SECONDS = 30 days;

    IMarketRegistry public immutable marketRegistry;
    IPositionManager public immutable positionManager;

    mapping(bytes32 => mapping(address => RepayPolicy)) private _policies;
    mapping(address => address) public authorizedDelegate;

    event PolicyUpdated(
        bytes32 indexed marketId,
        address indexed borrower,
        bool enabled,
        uint256 triggerHealthFactorWad,
        uint256 targetHealthFactorWad,
        uint256 maxRepayPerTx,
        uint256 cooldownSeconds,
        bool repayFullOnTrigger
    );

    event DelegateUpdated(address indexed borrower, address indexed delegate);

    event AgentRepayExecuted(
        bytes32 indexed marketId,
        address indexed borrower,
        address indexed executor,
        uint256 amountRepaid,
        uint256 postHealthFactorWad,
        bool automatic
    );

    error ZeroAddress();
    error MarketNotActive();
    error InvalidPolicyParams();
    error UnauthorizedExecutor();
    error PolicyDisabled();
    error NoDebtToRepay();
    error PositionAboveTrigger(uint256 currentHealthFactorWad, uint256 triggerHealthFactorWad);
    error CooldownActive(uint256 remainingSeconds);
    error InsufficientAllowanceOrBalance(uint256 available);
    error InvalidTargetHealthFactor();
    error OracleInvalidForTargetCalculation();
    error ZeroAmount();

    constructor(address marketRegistry_, address positionManager_) {
        if (marketRegistry_ == address(0) || positionManager_ == address(0)) {
            revert ZeroAddress();
        }
        marketRegistry = IMarketRegistry(marketRegistry_);
        positionManager = IPositionManager(positionManager_);
    }

    /// @notice Configures or updates the caller's onchain Auto-Repay Guard Policy for a market.
    function setPolicy(
        bytes32 marketId,
        bool enabled,
        uint256 triggerHealthFactorWad,
        uint256 targetHealthFactorWad,
        uint256 maxRepayPerTx,
        uint256 cooldownSeconds,
        bool repayFullOnTrigger
    ) external {
        IMarketRegistry.MarketConfig memory m = marketRegistry.getMarketConfig(marketId);
        if (!m.active) revert MarketNotActive();

        if (triggerHealthFactorWad < MIN_TRIGGER_HF_WAD) revert InvalidPolicyParams();
        if (!repayFullOnTrigger && targetHealthFactorWad <= triggerHealthFactorWad) {
            revert InvalidPolicyParams();
        }
        if (cooldownSeconds > MAX_COOLDOWN_SECONDS) revert InvalidPolicyParams();

        RepayPolicy storage p = _policies[marketId][msg.sender];
        p.enabled = enabled;
        p.triggerHealthFactorWad = triggerHealthFactorWad;
        p.targetHealthFactorWad = targetHealthFactorWad;
        p.maxRepayPerTx = maxRepayPerTx;
        p.cooldownSeconds = cooldownSeconds;
        p.repayFullOnTrigger = repayFullOnTrigger;

        emit PolicyUpdated(
            marketId,
            msg.sender,
            enabled,
            triggerHealthFactorWad,
            targetHealthFactorWad,
            maxRepayPerTx,
            cooldownSeconds,
            repayFullOnTrigger
        );
    }

    /// @notice Immediately disables the caller's Auto-Repay Guard Policy for a market.
    function disablePolicy(bytes32 marketId) external {
        RepayPolicy storage p = _policies[marketId][msg.sender];
        p.enabled = false;

        emit PolicyUpdated(
            marketId,
            msg.sender,
            false,
            p.triggerHealthFactorWad,
            p.targetHealthFactorWad,
            p.maxRepayPerTx,
            p.cooldownSeconds,
            p.repayFullOnTrigger
        );
    }

    /// @notice Sets or clears an optional delegate address authorized to trigger on-demand repayments.
    function setAuthorizedDelegate(address delegate) external {
        authorizedDelegate[msg.sender] = delegate;
        emit DelegateUpdated(msg.sender, delegate);
    }

    /// @notice Returns the stored Auto-Repay Guard Policy and lifetime agent stats for a borrower.
    function getPolicy(bytes32 marketId, address borrower) external view returns (RepayPolicy memory) {
        return _policies[marketId][borrower];
    }

    /// @notice Preview how much USDC is needed right now to raise a borrower's Health Factor to targetHealthFactorWad.
    function previewRepayToTargetHF(
        bytes32 marketId,
        address borrower,
        uint256 targetHealthFactorWad
    ) external view returns (uint256 repayAssetsNeeded, uint256 currentHealthFactorWad, bool oracleValid) {
        IMarketRegistry.MarketConfig memory m = marketRegistry.getMarketConfig(marketId);
        if (!m.active) return (0, type(uint256).max, false);

        IPositionManager.PositionSummary memory summary = positionManager.getPositionSummary(marketId, borrower);
        currentHealthFactorWad = summary.healthFactorWad;
        oracleValid = summary.oracleValid;

        if (summary.debtAssets == 0 || !summary.oracleValid || targetHealthFactorWad <= MergedMath.WAD) {
            return (0, currentHealthFactorWad, oracleValid);
        }
        if (summary.healthFactorWad >= targetHealthFactorWad) {
            return (0, currentHealthFactorWad, oracleValid);
        }

        uint8 debtDecimals = IERC20Metadata(ILendingPool(m.pool).asset()).decimals();
        repayAssetsNeeded = _computeRepayForTargetHF(
            summary.liquidationPowerUsdWad,
            summary.debtAssets,
            targetHealthFactorWad,
            debtDecimals
        );
    }

    /// @notice Read-only guard check showing whether a borrower's Auto-Repay Policy is ready to trigger.
    function previewAutoRepay(bytes32 marketId, address borrower)
        external
        view
        returns (
            bool eligible,
            uint8 statusCode,
            uint256 currentHealthFactorWad,
            uint256 recommendedRepayAssets,
            uint256 projectedHealthFactorWad
        )
    {
        IMarketRegistry.MarketConfig memory m = marketRegistry.getMarketConfig(marketId);
        RepayPolicy memory p = _policies[marketId][borrower];
        if (!m.active || !p.enabled) {
            return (false, STATUS_POLICY_DISABLED, type(uint256).max, 0, type(uint256).max);
        }

        IPositionManager.PositionSummary memory summary = positionManager.getPositionSummary(marketId, borrower);
        currentHealthFactorWad = summary.healthFactorWad;

        if (summary.debtAssets == 0) {
            return (false, STATUS_NO_DEBT, type(uint256).max, 0, type(uint256).max);
        }
        if (!summary.oracleValid) {
            return (false, STATUS_ORACLE_INVALID, currentHealthFactorWad, 0, currentHealthFactorWad);
        }
        if (summary.healthFactorWad > p.triggerHealthFactorWad) {
            return (false, STATUS_HEALTHY_ABOVE_TRIGGER, currentHealthFactorWad, 0, currentHealthFactorWad);
        }
        if (p.lastExecutedAt > 0 && block.timestamp < p.lastExecutedAt + p.cooldownSeconds) {
            return (false, STATUS_COOLDOWN_ACTIVE, currentHealthFactorWad, 0, currentHealthFactorWad);
        }

        address debtAsset = ILendingPool(m.pool).asset();
        uint8 debtDecimals = IERC20Metadata(debtAsset).decimals();

        uint256 needed = p.repayFullOnTrigger
            ? summary.debtAssets
            : _computeRepayForTargetHF(
                summary.liquidationPowerUsdWad,
                summary.debtAssets,
                p.targetHealthFactorWad,
                debtDecimals
            );

        if (p.maxRepayPerTx > 0 && needed > p.maxRepayPerTx) {
            needed = p.maxRepayPerTx;
        }

        uint256 available = _availablePullAmount(debtAsset, borrower);
        if (available == 0) {
            return (
                false,
                STATUS_INSUFFICIENT_BALANCE_OR_ALLOWANCE,
                currentHealthFactorWad,
                needed,
                currentHealthFactorWad
            );
        }

        recommendedRepayAssets = needed > available ? available : needed;
        if (recommendedRepayAssets >= summary.debtAssets) {
            recommendedRepayAssets = summary.debtAssets;
            projectedHealthFactorWad = type(uint256).max;
        } else {
            uint256 remainingDebtUsd = MergedMath.toWad(summary.debtAssets - recommendedRepayAssets, debtDecimals);
            projectedHealthFactorWad = remainingDebtUsd == 0
                ? type(uint256).max
                : summary.liquidationPowerUsdWad.wadDivDown(remainingDebtUsd);
        }

        return (true, STATUS_ELIGIBLE, currentHealthFactorWad, recommendedRepayAssets, projectedHealthFactorWad);
    }

    /// @notice On-demand repayment anytime via the agent (pass type(uint256).max for exact dust-safe full repay).
    /// @dev Callable by the borrower or their authorized delegate. Works even if oracle is stale.
    function executeRepayNow(bytes32 marketId, address borrower, uint256 assets)
        external
        nonReentrant
        returns (uint256 actualRepaid)
    {
        if (borrower == address(0)) revert ZeroAddress();
        if (msg.sender != borrower && msg.sender != authorizedDelegate[borrower]) {
            revert UnauthorizedExecutor();
        }
        if (assets == 0) revert ZeroAmount();

        IMarketRegistry.MarketConfig memory m = marketRegistry.getMarketConfig(marketId);
        if (!m.active) revert MarketNotActive();

        // Accrue interest first so exact current-block debt is known to the wei
        ILendingPool(m.pool).accrueInterest();
        uint256 exactDebt = positionManager.getUserDebt(marketId, borrower);
        if (exactDebt == 0) revert NoDebtToRepay();

        uint256 targetRepay = assets >= exactDebt ? exactDebt : assets;
        actualRepaid = _pullAndRepay(m, borrower, targetRepay, false);
    }

    /// @notice On-demand repayment to bring a borrower's Health Factor up to a desired target immediately.
    /// @dev Callable by the borrower or their authorized delegate.
    function executeRepayToTargetHF(bytes32 marketId, address borrower, uint256 targetHealthFactorWad)
        external
        nonReentrant
        returns (uint256 actualRepaid)
    {
        if (borrower == address(0)) revert ZeroAddress();
        if (msg.sender != borrower && msg.sender != authorizedDelegate[borrower]) {
            revert UnauthorizedExecutor();
        }
        if (targetHealthFactorWad <= MergedMath.WAD) revert InvalidTargetHealthFactor();

        IMarketRegistry.MarketConfig memory m = marketRegistry.getMarketConfig(marketId);
        if (!m.active) revert MarketNotActive();

        ILendingPool(m.pool).accrueInterest();
        IPositionManager.PositionSummary memory summary = positionManager.getPositionSummary(marketId, borrower);
        if (summary.debtAssets == 0) revert NoDebtToRepay();
        if (!summary.oracleValid) revert OracleInvalidForTargetCalculation();
        if (summary.healthFactorWad >= targetHealthFactorWad) revert InvalidTargetHealthFactor();

        uint8 debtDecimals = IERC20Metadata(ILendingPool(m.pool).asset()).decimals();
        uint256 needed = _computeRepayForTargetHF(
            summary.liquidationPowerUsdWad,
            summary.debtAssets,
            targetHealthFactorWad,
            debtDecimals
        );
        if (needed == 0) revert ZeroAmount();

        actualRepaid = _pullAndRepay(m, borrower, needed, false);
    }

    /// @notice Permissionlessly executes an active Auto-Repay Guard Policy once HF <= triggerHealthFactorWad.
    function executeAutoRepay(bytes32 marketId, address borrower)
        external
        nonReentrant
        returns (uint256 actualRepaid)
    {
        if (borrower == address(0)) revert ZeroAddress();
        IMarketRegistry.MarketConfig memory m = marketRegistry.getMarketConfig(marketId);
        if (!m.active) revert MarketNotActive();

        RepayPolicy storage p = _policies[marketId][borrower];
        if (!p.enabled) revert PolicyDisabled();

        if (p.lastExecutedAt > 0 && block.timestamp < p.lastExecutedAt + p.cooldownSeconds) {
            revert CooldownActive((p.lastExecutedAt + p.cooldownSeconds) - block.timestamp);
        }

        ILendingPool(m.pool).accrueInterest();
        IPositionManager.PositionSummary memory summary = positionManager.getPositionSummary(marketId, borrower);
        if (summary.debtAssets == 0) revert NoDebtToRepay();
        if (!summary.oracleValid) revert OracleInvalidForTargetCalculation();

        if (summary.healthFactorWad > p.triggerHealthFactorWad) {
            revert PositionAboveTrigger(summary.healthFactorWad, p.triggerHealthFactorWad);
        }

        uint8 debtDecimals = IERC20Metadata(ILendingPool(m.pool).asset()).decimals();
        uint256 needed = p.repayFullOnTrigger
            ? summary.debtAssets
            : _computeRepayForTargetHF(
                summary.liquidationPowerUsdWad,
                summary.debtAssets,
                p.targetHealthFactorWad,
                debtDecimals
            );

        if (p.maxRepayPerTx > 0 && needed > p.maxRepayPerTx) {
            needed = p.maxRepayPerTx;
        }
        if (needed == 0) revert ZeroAmount();

        actualRepaid = _pullAndRepay(m, borrower, needed, true);
    }

    function _pullAndRepay(
        IMarketRegistry.MarketConfig memory m,
        address borrower,
        uint256 desiredAmount,
        bool automatic
    ) internal returns (uint256 actualRepaid) {
        address debtAsset = ILendingPool(m.pool).asset();
        uint256 available = _availablePullAmount(debtAsset, borrower);
        if (available == 0) revert InsufficientAllowanceOrBalance(0);

        uint256 pullAmount = desiredAmount > available ? available : desiredAmount;
        if (pullAmount == 0) revert ZeroAmount();

        IERC20 token = IERC20(debtAsset);
        token.safeTransferFrom(borrower, address(this), pullAmount);
        token.forceApprove(m.pool, pullAmount);

        actualRepaid = positionManager.repayOnBehalf(m.marketId, borrower, pullAmount);

        // Clear residual approval and refund any unspent dust so contract holds zero funds at rest
        token.forceApprove(m.pool, 0);
        if (pullAmount > actualRepaid) {
            token.safeTransfer(borrower, pullAmount - actualRepaid);
        }

        RepayPolicy storage p = _policies[m.marketId][borrower];
        p.lastExecutedAt = block.timestamp;
        p.totalRepaidByAgent += actualRepaid;
        p.executionCount += 1;

        (uint256 postHf,) = positionManager.getHealthFactor(m.marketId, borrower);
        emit AgentRepayExecuted(m.marketId, borrower, msg.sender, actualRepaid, postHf, automatic);
    }

    function _availablePullAmount(address debtAsset, address borrower) internal view returns (uint256) {
        IERC20 token = IERC20(debtAsset);
        uint256 bal = token.balanceOf(borrower);
        uint256 allow = token.allowance(borrower, address(this));
        return bal < allow ? bal : allow;
    }

    /// @dev Computes the debt token amount to repay so that liquidationPower / newDebt >= targetHF.
    function _computeRepayForTargetHF(
        uint256 liquidationPowerUsdWad,
        uint256 currentDebtAssets,
        uint256 targetHealthFactorWad,
        uint8 debtDecimals
    ) internal pure returns (uint256) {
        if (currentDebtAssets == 0) return 0;
        if (liquidationPowerUsdWad == 0) return currentDebtAssets;

        // targetDebtUsdWad = floor(liquidationPowerUsdWad * WAD / targetHealthFactorWad)
        uint256 targetDebtUsdWad = liquidationPowerUsdWad.wadDivDown(targetHealthFactorWad);
        uint256 targetDebtAssets = MergedMath.fromWadDown(targetDebtUsdWad, debtDecimals);

        if (targetDebtAssets >= currentDebtAssets) {
            return 0;
        }
        return currentDebtAssets - targetDebtAssets;
    }
}
