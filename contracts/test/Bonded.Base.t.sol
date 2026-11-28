// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {Bonded} from "../contracts/Bonded.sol";
import {ProviderBond} from "../contracts/bonds/ProviderBond.sol";
import {EvaluatorStake} from "../contracts/bonds/EvaluatorStake.sol";
import {MockIdentity} from "../contracts/mocks/MockIdentity.sol";
import {MockReputation} from "../contracts/mocks/MockReputation.sol";
import {BlockableERC20} from "./BlockableERC20.sol";

/// @dev Shared fixture + helpers. No test functions here.
abstract contract BondedTestBase is Test {
    BlockableERC20 internal usdc;
    MockIdentity internal identity;
    MockReputation internal rep;
    ProviderBond internal bond;
    EvaluatorStake internal stake;
    Bonded internal core;

    address internal treasury = makeAddr("treasury");
    address internal client = makeAddr("client");
    address internal client2 = makeAddr("client2");
    address internal provider = makeAddr("provider");
    address internal provider2 = makeAddr("provider2");
    address internal evalOwner = makeAddr("evalOwner");
    address internal evalOwner2 = makeAddr("evalOwner2");
    address internal stranger = makeAddr("stranger");

    uint256 internal constant AGENT = 1;
    uint256 internal constant AGENT2 = 2;
    uint256 internal constant BUDGET = 100e6;
    uint256 internal constant STAKE_AMT = 1_000e6;
    uint256 internal constant WALLET = 1e15;
    uint64 internal constant WINDOW = 7 days;

    function setUp() public virtual {
        usdc = new BlockableERC20();
        identity = new MockIdentity();
        rep = new MockReputation();
        _deploySystem(2000, 500);
        _setupAgent(AGENT, evalOwner, STAKE_AMT);
        _setupAgent(AGENT2, evalOwner2, STAKE_AMT);
    }

    /// @dev Deploys bond/stake/core (deployer = this test) and wires approvals for the actors.
    function _deploySystem(uint16 bondBP, uint16 feeBP) internal {
        bond = new ProviderBond(address(usdc), bondBP);
        stake = new EvaluatorStake(
            address(usdc), address(identity), address(rep), treasury, 10e6, 5000e6, 15000, 4, 5, 7 days
        );
        core = new Bonded(address(usdc), address(bond), address(stake), feeBP);
        bond.setCore(address(core));
        stake.setCore(address(core));
        address[2] memory clients = [client, client2];
        address[2] memory provs = [provider, provider2];
        for (uint256 i; i < 2; ++i) {
            if (usdc.balanceOf(clients[i]) < WALLET) usdc.mint(clients[i], WALLET);
            if (usdc.balanceOf(provs[i]) < WALLET) usdc.mint(provs[i], WALLET);
            vm.prank(clients[i]);
            usdc.approve(address(core), type(uint256).max);
            vm.prank(provs[i]);
            usdc.approve(address(bond), type(uint256).max);
        }
    }

    function _setupAgent(uint256 id, address owner_, uint256 amount) internal {
        identity.mint(id, owner_);
        usdc.mint(owner_, amount);
        vm.startPrank(owner_);
        usdc.approve(address(stake), type(uint256).max);
        stake.stake(id, amount);
        stake.setMaxBudget(id, type(uint128).max);
        stake.setMaxExpiryDuration(id, 30 days);
        vm.stopPrank();
    }

    // ---- job flow helpers ----
    function _post(uint256 budget) internal returns (uint256 id) {
        vm.prank(client);
        id = core.createJob(uint64(block.timestamp + 2 days), budget, "Title", "Desc");
    }

    function _apply(uint256 jobId, uint256 agentId) internal {
        vm.prank(identity.ownerOf(agentId));
        core.applyAsAgent(jobId, agentId);
    }

    function _approve(uint256 jobId, uint256 agentId) internal {
        vm.prank(client);
        core.approveAgent(jobId, agentId);
    }

    function _claim(uint256 jobId, address p) internal {
        vm.prank(p);
        core.claimJob(jobId);
    }

    function _submit(uint256 jobId, address p) internal {
        vm.prank(p);
        core.submit(jobId, "ipfs://result");
    }

    function _evalOf(uint256 jobId) internal view returns (address) {
        (,, uint256 agentId,,,,,) = _job(jobId);
        return identity.ownerOf(agentId);
    }

    function _complete(uint256 jobId) internal {
        vm.prank(_evalOf(jobId));
        core.complete(jobId);
    }

    function _rejectJob(uint256 jobId) internal {
        vm.prank(_evalOf(jobId));
        core.reject(jobId);
    }

    function _rate(uint256 jobId, uint8 score) internal {
        vm.prank(client);
        core.rateEvaluator(jobId, score);
    }

    function _open(uint256 budget, uint256 agentId) internal returns (uint256 id) {
        id = _post(budget);
        _apply(id, agentId);
        _approve(id, agentId);
    }

    function _claimed(uint256 budget, uint256 agentId, address p) internal returns (uint256 id) {
        id = _open(budget, agentId);
        _claim(id, p);
    }

    function _submitted(uint256 budget, uint256 agentId, address p) internal returns (uint256 id) {
        id = _claimed(budget, agentId, p);
        _submit(id, p);
    }

    function _completed(uint256 budget, uint256 agentId, address p) internal returns (uint256 id) {
        id = _submitted(budget, agentId, p);
        _complete(id);
    }

    function _job(uint256 jobId)
        internal
        view
        returns (
            address cl,
            address prov,
            uint256 agentId,
            uint256 budget,
            uint64 expiredAt,
            uint64 submittedAt,
            uint64 resolvedAt,
            Bonded.Status status
        )
    {
        (cl, prov, agentId, budget, expiredAt, submittedAt, resolvedAt, status,,,) = core.jobs(jobId);
    }

    function _status(uint256 jobId) internal view returns (Bonded.Status s) {
        (,,,,,,, s,,,) = core.jobs(jobId);
    }

    function _agent(uint256 id)
        internal
        view
        returns (uint256 stk, uint32 count, bool offline, bool pendingSlash, bool retired)
    {
        (stk,,, count,,,, offline, pendingSlash, retired) = stake.agents(id);
    }

    function _bal(address who) internal view returns (uint256) {
        return usdc.balanceOf(who);
    }
}
