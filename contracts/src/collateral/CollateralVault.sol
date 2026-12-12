// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IB20Token} from "../interfaces/IB20Token.sol";
import {ICollateralVault} from "../interfaces/ICollateralVault.sol";
import {IMarketRegistry} from "../interfaces/IMarketRegistry.sol";

/// @title CollateralVault
/// @notice Non-reentrant custody vault for B20 tokenized equity collateral.
/// @dev Collateral accounting is strictly segregated by (marketId, user, token).
///      Raw custody balances are stored onchain while share-equivalent reads dynamically
///      reflect live B20 corporate-action multipliers.
///      No privileged admin function can arbitrarily seize user collateral.
contract CollateralVault is ICollateralVault, AccessControl, ReentrancyGuard {
    using SafeERC20 for IERC20;

    bytes32 public constant POSITION_MANAGER_ROLE = keccak256("POSITION_MANAGER_ROLE");

    IMarketRegistry public immutable marketRegistry;

    mapping(bytes32 => mapping(address => mapping(address => uint256))) private _rawCollateral;
    mapping(bytes32 => mapping(address => uint256)) private _totalRawCollateral;

    error ZeroAddress();
    error ZeroAmount();
    error InsufficientCollateral();
    error TransferAmountMismatch();

    constructor(address _marketRegistry, address governance) {
        if (_marketRegistry == address(0) || governance == address(0)) revert ZeroAddress();
        marketRegistry = IMarketRegistry(_marketRegistry);
        _grantRole(DEFAULT_ADMIN_ROLE, governance);
    }

    /// @inheritdoc ICollateralVault
    function rawCollateralOf(bytes32 marketId, address user, address token) external view override returns (uint256) {
        return _rawCollateral[marketId][user][token];
    }

    /// @inheritdoc ICollateralVault
    function totalRawCollateral(bytes32 marketId, address token) external view override returns (uint256) {
        return _totalRawCollateral[marketId][token];
    }

    /// @inheritdoc ICollateralVault
    function scaledCollateralOf(bytes32 marketId, address user, address token)
        external
        view
        override
        returns (uint256)
    {
        uint256 raw = _rawCollateral[marketId][user][token];
        return _toScaled(token, raw);
    }

    /// @inheritdoc ICollateralVault
    function depositCollateral(bytes32 marketId, address user, address token, uint256 rawAmount)
        external
        override
        onlyRole(POSITION_MANAGER_ROLE)
        nonReentrant
        returns (uint256 scaledAmount)
    {
        if (rawAmount == 0) revert ZeroAmount();

        uint256 balanceBefore = IERC20(token).balanceOf(address(this));
        IERC20(token).safeTransferFrom(user, address(this), rawAmount);
        uint256 balanceAfter = IERC20(token).balanceOf(address(this));

        // Reject fee-on-transfer or silent partial transfers
        if (balanceAfter < balanceBefore || balanceAfter - balanceBefore != rawAmount) {
            revert TransferAmountMismatch();
        }

        _rawCollateral[marketId][user][token] += rawAmount;
        _totalRawCollateral[marketId][token] += rawAmount;
        scaledAmount = _toScaled(token, rawAmount);

        emit CollateralDeposited(marketId, user, token, rawAmount, scaledAmount);
    }

    /// @inheritdoc ICollateralVault
    function withdrawCollateral(
        bytes32 marketId,
        address user,
        address token,
        address recipient,
        uint256 rawAmount
    ) external override onlyRole(POSITION_MANAGER_ROLE) nonReentrant returns (uint256 scaledAmount) {
        if (rawAmount == 0) revert ZeroAmount();
        if (recipient == address(0)) revert ZeroAddress();

        uint256 currentRaw = _rawCollateral[marketId][user][token];
        if (currentRaw < rawAmount) revert InsufficientCollateral();

        _rawCollateral[marketId][user][token] = currentRaw - rawAmount;
        _totalRawCollateral[marketId][token] -= rawAmount;
        scaledAmount = _toScaled(token, rawAmount);

        IERC20(token).safeTransfer(recipient, rawAmount);

        emit CollateralWithdrawn(marketId, user, token, recipient, rawAmount, scaledAmount);
    }

    /// @inheritdoc ICollateralVault
    function seizeCollateral(
        bytes32 marketId,
        address borrower,
        address token,
        address liquidator,
        uint256 rawAmount
    ) external override onlyRole(POSITION_MANAGER_ROLE) nonReentrant returns (uint256 scaledAmount) {
        if (rawAmount == 0) revert ZeroAmount();
        if (liquidator == address(0)) revert ZeroAddress();

        uint256 currentRaw = _rawCollateral[marketId][borrower][token];
        if (currentRaw < rawAmount) revert InsufficientCollateral();

        _rawCollateral[marketId][borrower][token] = currentRaw - rawAmount;
        _totalRawCollateral[marketId][token] -= rawAmount;
        scaledAmount = _toScaled(token, rawAmount);

        IERC20(token).safeTransfer(liquidator, rawAmount);

        emit CollateralSeized(marketId, borrower, liquidator, token, rawAmount, scaledAmount);
    }

    function _toScaled(address token, uint256 rawAmount) internal view returns (uint256) {
        if (rawAmount == 0) return 0;
        IMarketRegistry.AssetRiskConfig memory cfg = marketRegistry.getAssetConfig(token);
        if (cfg.isB20) {
            return IB20Token(token).toScaledBalance(rawAmount);
        }
        return rawAmount;
    }
}
