// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {MergedRepayAgent} from "../src/agent/MergedRepayAgent.sol";

/// @notice Deploys MergedRepayAgent wired to the live Base Sepolia MarketRegistry and PositionManager.
contract DeployRepayAgent is Script {
    address constant MARKET_REGISTRY = 0x1c04AB593c40A8c4d9713402b8CF2b9045931aBb;
    address constant POSITION_MANAGER = 0xd641F9405Ba2eBd6041A015994c184A4484017De;

    function run() external returns (MergedRepayAgent agent) {
        uint256 deployerKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        vm.startBroadcast(deployerKey);

        agent = new MergedRepayAgent(MARKET_REGISTRY, POSITION_MANAGER);

        vm.stopBroadcast();

        console2.log("MergedRepayAgent deployed at:", address(agent));
    }
}
