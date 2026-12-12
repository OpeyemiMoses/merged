// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title ILendingPool
/// @notice Per-market USDC liquidity pool with cumulative borrow index and reserve accounting.
interface ILendingPool {
    event Supply(address indexed caller, address indexed receiver, uint256 assets);
    event Withdraw(address indexed caller, address indexed receiver, uint256 assets);
    event Borrow(bytes32 indexed marketId, address indexed borrower, uint256 assets, uint256 scaledDebtAdded);
    event Repay(bytes32 indexed marketId, address indexed payer, address indexed borrower, uint256 assets, uint256 scaledDebtBurned);
    event InterestAccrued(
        bytes32 indexed marketId,
        uint256 interestAccrued,
        uint256 reserveAccrued,
        uint256 newBorrowIndexRay,
        uint256 newTotalBorrows
    );
    event ReserveAccrued(bytes32 indexed marketId, uint256 amount, uint256 totalReserves);
    event ReserveTransferred(bytes32 indexed marketId, address indexed protocolReserve, uint256 amount);

    function marketId() external view returns (bytes32);
    function asset() external view returns (address);
    function supplyVault() external view returns (address);
    function reserveFactorBps() external view returns (uint16);

    function totalCash() external view returns (uint256);
    function totalBorrows() external view returns (uint256);
    function totalScaledBorrows() external view returns (uint256);
    function totalReserves() external view returns (uint256);
    function borrowIndexRay() external view returns (uint256);
    function lastAccrualTimestamp() external view returns (uint256);

    function accrueInterest() external returns (uint256 newBorrowIndexRay);
    function previewBorrowIndexRay() external view returns (uint256);
    function previewTotalBorrows() external view returns (uint256);
    function previewTotalReserves() external view returns (uint256);

    function totalSupplierAssets() external view returns (uint256);
    function availableLiquidity() external view returns (uint256);
    function utilizationRay() external view returns (uint256);
    function borrowRatePerYearRay() external view returns (uint256);
    function supplyRatePerYearRay() external view returns (uint256);

    function onVaultDeposit(address from, uint256 assets) external;
    function onVaultWithdraw(address to, uint256 assets) external;

    function executeBorrow(address borrower, uint256 assets) external returns (uint256 scaledDebtAdded);
    function executeRepay(address payer, address borrower, uint256 assets, uint256 borrowerScaledDebt)
        external
        returns (uint256 actualRepaid, uint256 scaledDebtBurned);
    function sweepReserves() external returns (uint256 swept);
}
