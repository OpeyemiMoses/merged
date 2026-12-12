// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {MockUSDC} from "../src/mocks/MockUSDC.sol";
import {MockB20Token} from "../src/mocks/MockB20Token.sol";
import {MergedTestnetFaucet} from "../src/mocks/MergedTestnetFaucet.sol";

contract DeployFaucetBaseSepolia is Script {
    address constant USDC = 0x694d026698354D7958C350384BB6756C77D2Bc05;
    address constant M_AAPL = 0x01F7c215b1425C581136fB3E08E2741bf03f36B3;
    address constant M_NVDA = 0xf7735e44356114F4836Cc2b5De4B29b0419A4165;

    function run() external {
        require(block.chainid == 84532, "Base Sepolia only");

        uint256 deployerKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address deployer = vm.addr(deployerKey);

        vm.startBroadcast(deployerKey);

        address[] memory stocks = new address[](2);
        stocks[0] = M_AAPL;
        stocks[1] = M_NVDA;
        MergedTestnetFaucet faucet = new MergedTestnetFaucet(deployer, USDC, stocks);

        MockUSDC(USDC).grantRole(MockUSDC(USDC).MINTER_ROLE(), address(faucet));
        MockB20Token(M_AAPL).grantRole(MockB20Token(M_AAPL).ISSUER_ADMIN_ROLE(), address(faucet));
        MockB20Token(M_NVDA).grantRole(MockB20Token(M_NVDA).ISSUER_ADMIN_ROLE(), address(faucet));

        // Live smoke claim from deployer to confirm claimBundle() works onchain
        faucet.claimBundle();

        vm.stopBroadcast();

        console2.log("MergedTestnetFaucet deployed:", address(faucet));
    }
}
