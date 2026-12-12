// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {InterestRateModel} from "../../src/interest/InterestRateModel.sol";
import {MergedMath} from "../../src/libraries/MergedMath.sol";

contract InterestRateModelTest is Test {
    InterestRateModel internal model;

    function setUp() public {
        // Blueprint initial simulation parameters:
        // Base 2%, Optimal U 80%, Slope1 8%, Slope2 36%
        model = new InterestRateModel(0.02e27, 0.80e27, 0.08e27, 0.36e27);
    }

    function test_BorrowRatesAlongKinkCurve() public view {
        // 0% utilization -> 2% APR
        assertEq(model.getBorrowRatePerYear(0), 0.02e27);

        // 40% utilization -> 2% + 8% * (40/80) = 6% APR
        assertEq(model.getBorrowRatePerYear(0.40e27), 0.06e27);

        // 80% utilization (kink) -> 2% + 8% = 10% APR
        assertEq(model.getBorrowRatePerYear(0.80e27), 0.10e27);

        // 90% utilization -> 10% + 36% * (10/20) = 28% APR
        assertEq(model.getBorrowRatePerYear(0.90e27), 0.28e27);

        // 100% utilization -> 10% + 36% = 46% APR
        assertEq(model.getBorrowRatePerYear(1.00e27), 0.46e27);
    }

    function test_SupplyRateAccountingWithReserveFactor() public view {
        // At 80% U, borrow APR = 10%, reserve factor = 10% (1000 bps)
        // Supply APR = 10% * 80% * 90% = 7.2% APR
        uint256 supplyRate = model.getSupplyRatePerYear(0.80e27, 1_000);
        assertEq(supplyRate, 0.072e27);
    }

    function test_UtilizationCalculation() public view {
        // Cash = 200, Borrows = 800, Reserves = 0 -> U = 80%
        assertEq(model.getUtilization(200e6, 800e6, 0), 0.80e27);

        // Zero borrows -> U = 0%
        assertEq(model.getUtilization(1_000e6, 0, 0), 0);

        // Cash = 100, Borrows = 900, Reserves = 100 -> Supply = 900 -> U = 100%
        assertEq(model.getUtilization(100e6, 900e6, 100e6), MergedMath.RAY);
    }

    function test_InvalidParamsRevert() public {
        vm.expectRevert(InterestRateModel.InvalidOptimalUtilization.selector);
        new InterestRateModel(0.02e27, 0, 0.08e27, 0.36e27);

        vm.expectRevert(InterestRateModel.InvalidOptimalUtilization.selector);
        new InterestRateModel(0.02e27, MergedMath.RAY, 0.08e27, 0.36e27);

        vm.expectRevert(InterestRateModel.RateExceedsMaxBound.selector);
        new InterestRateModel(2e27, 0.80e27, 2e27, 2e27);
    }
}
