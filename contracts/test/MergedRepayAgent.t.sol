// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {BaseTest} from "./BaseTest.sol";
import {MergedRepayAgent} from "../src/agent/MergedRepayAgent.sol";

contract MergedRepayAgentTest is BaseTest {
    MergedRepayAgent public agent;
    address public keeper = makeAddr("keeper");
    address public delegate = makeAddr("delegate");

    function setUp() public override {
        super.setUp();
        agent = new MergedRepayAgent(address(registry), address(positionManager));

        // Supply USDC liquidity into AAPL vault so borrower1 can borrow
        vm.startPrank(supplier1);
        usdc.approve(address(aaplPool), 50_000e6);
        aaplVault.deposit(50_000e6, supplier1);
        vm.stopPrank();

        // Seed borrower1 with collateral & borrow USDC to create an active position
        // 100 mAAPL @ $200 = $20,000 collateral, 70% liq threshold => $14,000 liq power
        // Borrow $8,000 USDC => initial HF = 14,000 / 8,000 = 1.75
        vm.startPrank(borrower1);
        mAAPL.approve(address(collateralVault), type(uint256).max);
        positionManager.depositCollateral(MARKET_AAPL, address(mAAPL), 100e18);
        positionManager.borrow(MARKET_AAPL, 8_000e6);
        vm.stopPrank();
    }

    function test_ExecuteRepayNowPartialAndFullDustSafe() public {
        vm.startPrank(borrower1);
        usdc.approve(address(agent), 15_000e6);

        uint256 repaid = agent.executeRepayNow(MARKET_AAPL, borrower1, 2_000e6);
        assertEq(repaid, 2_000e6);
        assertEq(positionManager.getUserDebt(MARKET_AAPL, borrower1), 6_000e6);
        assertEq(usdc.balanceOf(address(agent)), 0, "Agent must hold zero USDC at rest");

        // Advance time to accrue real interest, then full-repay via agent
        vm.warp(block.timestamp + 30 days);
        uint256 fullRepaid = agent.executeRepayNow(MARKET_AAPL, borrower1, type(uint256).max);
        assertGt(fullRepaid, 6_000e6, "Accrued interest included in full repay");
        assertEq(positionManager.getUserDebt(MARKET_AAPL, borrower1), 0, "Residual debt must be zero");
        assertEq(usdc.balanceOf(address(agent)), 0, "Agent must hold zero USDC after full repay");

        MergedRepayAgent.RepayPolicy memory p = agent.getPolicy(MARKET_AAPL, borrower1);
        assertEq(p.executionCount, 2);
        assertEq(p.totalRepaidByAgent, repaid + fullRepaid);
        vm.stopPrank();
    }

    function test_ExecuteRepayToTargetHF() public {
        // Initial HF = 1.75 ($14,000 liq power / $8,000 debt).
        // Bringing HF to 2.50 requires debt <= $14,000 / 2.5 = $5,600 => repay $2,400.
        (uint256 needed,, bool valid) = agent.previewRepayToTargetHF(MARKET_AAPL, borrower1, 2.5e18);
        assertTrue(valid);
        assertEq(needed, 2_400e6);

        vm.startPrank(borrower1);
        usdc.approve(address(agent), 5_000e6);
        uint256 repaid = agent.executeRepayToTargetHF(MARKET_AAPL, borrower1, 2.5e18);
        vm.stopPrank();

        assertEq(repaid, 2_400e6);
        (uint256 postHf,) = positionManager.getHealthFactor(MARKET_AAPL, borrower1);
        assertGe(postHf, 2.5e18, "Post HF must meet or exceed target");
        assertEq(usdc.balanceOf(address(agent)), 0);
    }

    function test_PermissionlessAutoRepayOnPriceDrop() public {
        vm.startPrank(borrower1);
        usdc.approve(address(agent), 10_000e6);
        agent.setPolicy(MARKET_AAPL, true, 1.4e18, 2.0e18, 5_000e6, 60, false);
        vm.stopPrank();

        // While healthy (HF = 1.75 > 1.40), keeper cannot trigger
        (bool eligibleBefore, uint8 statusBefore,,,) = agent.previewAutoRepay(MARKET_AAPL, borrower1);
        assertFalse(eligibleBefore);
        assertEq(statusBefore, agent.STATUS_HEALTHY_ABOVE_TRIGGER());

        vm.prank(keeper);
        vm.expectRevert();
        agent.executeAutoRepay(MARKET_AAPL, borrower1);

        // Simulate AAPL price dropping from $200 to $150 -> collateral $15,000, liq power $10,500
        // HF drops to 10,500 / 8,000 = 1.3125 <= 1.40 trigger!
        // To restore to 2.00 HF: target debt = 10,500 / 2 = $5,250 => repay $2,750
        vm.prank(governance);
        aaplFeed.updateAnswer(150e8);

        (bool eligibleAfter, uint8 statusAfter, uint256 curHf, uint256 recRepay, uint256 projHf) =
            agent.previewAutoRepay(MARKET_AAPL, borrower1);
        assertTrue(eligibleAfter);
        assertEq(statusAfter, agent.STATUS_ELIGIBLE());
        assertLt(curHf, 1.4e18);
        assertEq(recRepay, 2_750e6);
        assertGe(projHf, 2.0e18);

        // Permissionless keeper triggers automatic guard repayment
        vm.prank(keeper);
        uint256 actualRepaid = agent.executeAutoRepay(MARKET_AAPL, borrower1);
        assertEq(actualRepaid, 2_750e6);

        (uint256 finalHf,) = positionManager.getHealthFactor(MARKET_AAPL, borrower1);
        assertGe(finalHf, 2.0e18, "Position rescued back to target HF");
        assertEq(usdc.balanceOf(address(agent)), 0);
    }

    function test_AuthorizedDelegateAndUnauthorizedRejection() public {
        vm.prank(borrower1);
        usdc.approve(address(agent), 5_000e6);

        // Unauthorized keeper cannot call manual executeRepayNow
        vm.prank(keeper);
        vm.expectRevert(MergedRepayAgent.UnauthorizedExecutor.selector);
        agent.executeRepayNow(MARKET_AAPL, borrower1, 1_000e6);

        // Borrower authorizes delegate, delegate can execute repayment on borrower's behalf
        vm.prank(borrower1);
        agent.setAuthorizedDelegate(delegate);

        vm.prank(delegate);
        uint256 repaid = agent.executeRepayNow(MARKET_AAPL, borrower1, 1_000e6);
        assertEq(repaid, 1_000e6);
    }
}
