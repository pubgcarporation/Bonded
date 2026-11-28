// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {BondedTestBase} from "./Bonded.Base.t.sol";
import {Bonded} from "../contracts/Bonded.sol";
import {ProviderBond} from "../contracts/bonds/ProviderBond.sol";
import {EvaluatorStake} from "../contracts/bonds/EvaluatorStake.sol";

contract BondedLifecycleTest is BondedTestBase {
    // ---------------- deployment ----------------
    function test_Deploy_WiresSystem() public view {
        assertEq(address(core.usdc()), address(usdc));
        assertEq(address(core.providerBond()), address(bond));
        assertEq(address(core.evaluatorStake()), address(stake));
        assertEq(core.evaluatorFeeBP(), 500);
        assertEq(bond.core(), address(core));
        assertEq(stake.core(), address(core));
        assertEq(bond.bondBP(), 2000);
        assertEq(bond.bondRequired(BUDGET), 20e6);
        assertEq(stake.ratingWindow(), 7 days);
        assertEq(stake.treasury(), treasury);
    }

    // ---------------- createJob ----------------
    function test_CreateJob_EscrowsBudgetAndEmits() public {
        uint64 exp = uint64(block.timestamp + 2 days);
        uint256 before_ = _bal(client);
        vm.expectEmit(true, true, false, true, address(core));
        emit Bonded.JobCreated(1, client, BUDGET, exp, "Title");
        vm.prank(client);
        uint256 id = core.createJob(exp, BUDGET, "Title", "Desc");
        assertEq(id, 1);
        assertEq(core.jobCount(), 1);
        assertEq(_bal(client), before_ - BUDGET);
        assertEq(_bal(address(core)), BUDGET);
        (address cl,,, uint256 b, uint64 e,,, Bonded.Status s) = _job(id);
        assertEq(cl, client);
        assertEq(b, BUDGET);
        assertEq(e, exp);
        assertTrue(s == Bonded.Status.Posted);
    }

    // ---------------- happy path ----------------
    function test_HappyPath_ApplyApproveClaimSubmitCompleteRate() public {
        uint256 provStart = _bal(provider);
        uint256 evalStart = _bal(evalOwner);
        uint256 id = _post(BUDGET);

        vm.expectEmit(true, true, true, true, address(core));
        emit Bonded.AgentApplied(id, AGENT, evalOwner);
        _apply(id, AGENT);
        assertTrue(_status(id) == Bonded.Status.AgentPending);
        assertEq(core.applicants(id).length, 1);
        assertEq(stake.snapshotOf(AGENT, id), 150e6); // 1.5x coverage

        vm.expectEmit(true, true, false, true, address(core));
        emit Bonded.AgentApproved(id, AGENT);
        _approve(id, AGENT);
        assertTrue(_status(id) == Bonded.Status.Open);
        assertEq(core.applicants(id).length, 0);

        vm.expectEmit(true, true, false, true, address(core));
        emit Bonded.JobClaimed(id, provider, 20e6);
        _claim(id, provider);
        assertTrue(_status(id) == Bonded.Status.Claimed);
        assertEq(_bal(provider), provStart - 20e6);
        assertEq(_bal(address(bond)), 20e6);
        assertEq(bond.bondOf(id), 20e6);
        assertTrue(bond.locked(id));

        vm.expectEmit(true, false, false, true, address(core));
        emit Bonded.JobSubmitted(id, "ipfs://result");
        _submit(id, provider);
        assertTrue(_status(id) == Bonded.Status.Submitted);

        vm.expectEmit(true, false, false, true, address(core));
        emit Bonded.JobCompleted(id, 95e6, 5e6);
        _complete(id);
        assertTrue(_status(id) == Bonded.Status.Completed);
        assertEq(_bal(provider), provStart + 95e6); // net of fee, bond returned
        assertEq(_bal(evalOwner), evalStart + 5e6);
        assertEq(_bal(address(core)), 0);
        assertEq(_bal(address(bond)), 0);
        assertFalse(bond.locked(id));

        vm.expectEmit(true, true, false, true, address(core));
        emit Bonded.EvaluatorRated(id, AGENT, 80);
        _rate(id, 8);
        assertTrue(core.rated(id));
        assertEq(stake.scoreOf(AGENT), 80);
    }

    function test_Submit_StoresSubmissionAndTimestamp() public {
        uint256 id = _claimed(BUDGET, AGENT, provider);
        skip(1 hours);
        _submit(id, provider);
        (,,,,, uint64 subAt,,) = _job(id);
        assertEq(subAt, block.timestamp);
        (,,,,,,,,,, string memory sub) = core.jobs(id);
        assertEq(sub, "ipfs://result");
    }

    function test_Complete_ResolvedAtAndLockWindow() public {
        uint256 id = _completed(BUDGET, AGENT, provider);
        (,,,,,, uint64 resolvedAt,) = _job(id);
        assertEq(resolvedAt, block.timestamp);
        assertEq(stake.unlockAt(AGENT, id), uint64(block.timestamp) + WINDOW);
    }

    // ---------------- agent application mgmt ----------------
    function test_ApproveAgent_ReleasesOtherApplicants() public {
        uint256 id = _post(BUDGET);
        _apply(id, AGENT);
        _apply(id, AGENT2);
        assertEq(core.applicants(id).length, 2);
        vm.expectEmit(true, true, false, true, address(core));
        emit Bonded.AgentRejected(id, AGENT2);
        _approve(id, AGENT);
        assertEq(core.applicants(id).length, 0);
        assertEq(stake.snapshotOf(AGENT2, id), 0);
        // AGENT2 is idle again -> can reconfigure
        vm.prank(evalOwner2);
        stake.setMaxBudget(AGENT2, 1e6);
        assertEq(stake.snapshotOf(AGENT, id), 150e6);
    }

    function test_RejectAgent_LastApplicantReturnsJobToPosted() public {
        uint256 id = _post(BUDGET);
        _apply(id, AGENT);
        _apply(id, AGENT2);
        vm.expectEmit(true, true, false, true, address(core));
        emit Bonded.AgentRejected(id, AGENT);
        vm.prank(client);
        core.rejectAgent(id, AGENT);
        assertTrue(_status(id) == Bonded.Status.AgentPending);
        assertEq(core.applicants(id).length, 1);
        vm.prank(client);
        core.rejectAgent(id, AGENT2);
        assertTrue(_status(id) == Bonded.Status.Posted);
        assertEq(core.applicants(id).length, 0);
        assertEq(stake.snapshotOf(AGENT, id), 0);
    }

    // ---------------- reject ----------------
    function test_Reject_RefundsClientAndSplitsBond() public {
        uint256 clientStart = _bal(client);
        uint256 provStart = _bal(provider);
        uint256 evalStart = _bal(evalOwner);
        uint256 id = _submitted(BUDGET, AGENT, provider);
        vm.expectEmit(true, false, false, true, address(core));
        emit Bonded.JobRejected(id, BUDGET);
        _rejectJob(id);
        assertTrue(_status(id) == Bonded.Status.Rejected);
        // bond 20e6: evaluator gets fee 5e6, client gets remaining 15e6
        assertEq(_bal(client), clientStart + 15e6);
        assertEq(_bal(evalOwner), evalStart + 5e6);
        assertEq(_bal(provider), provStart - 20e6);
        assertEq(_bal(address(core)), 0);
        assertEq(_bal(address(bond)), 0);
        // can be rated after rejection
        _rate(id, 3);
        assertEq(stake.scoreOf(AGENT), 30);
    }

    // ---------------- cancel ----------------
    function test_Cancel_Posted_FullRefund() public {
        uint256 start = _bal(client);
        uint256 id = _post(BUDGET);
        vm.expectEmit(true, false, false, true, address(core));
        emit Bonded.JobCancelled(id, 0);
        vm.prank(client);
        core.cancelJob(id);
        assertTrue(_status(id) == Bonded.Status.Cancelled);
        assertEq(_bal(client), start);
        assertEq(_bal(address(core)), 0);
    }

    function test_Cancel_AgentPending_FullRefundAndReleasesApplicants() public {
        uint256 start = _bal(client);
        uint256 id = _post(BUDGET);
        _apply(id, AGENT);
        _apply(id, AGENT2);
        vm.prank(client);
        core.cancelJob(id);
        assertEq(_bal(client), start);
        assertEq(core.applicants(id).length, 0);
        assertEq(stake.snapshotOf(AGENT, id), 0);
        assertEq(stake.snapshotOf(AGENT2, id), 0);
    }

    function test_Cancel_Open_Charges1PercentFeeToEvaluator() public {
        uint256 start = _bal(client);
        uint256 evalStart = _bal(evalOwner);
        uint256 id = _open(BUDGET, AGENT);
        vm.expectEmit(true, false, false, true, address(core));
        emit Bonded.JobCancelled(id, 1e6);
        vm.prank(client);
        core.cancelJob(id);
        assertTrue(_status(id) == Bonded.Status.Cancelled);
        assertEq(_bal(client), start - 1e6);
        assertEq(_bal(evalOwner), evalStart + 1e6);
        assertEq(_bal(address(core)), 0);
        assertEq(stake.snapshotOf(AGENT, id), 0);
    }

    // ---------------- refunds ----------------
    function test_ClaimRefund_Posted_AfterExpiry() public {
        uint256 start = _bal(client);
        uint256 id = _post(BUDGET);
        skip(2 days);
        vm.expectEmit(true, false, false, true, address(core));
        emit Bonded.JobExpired(id);
        vm.prank(stranger);
        core.claimRefund(id);
        assertTrue(_status(id) == Bonded.Status.Expired);
        assertEq(_bal(client), start);
    }

    function test_ClaimRefund_AgentPending_AfterExpiry() public {
        uint256 start = _bal(client);
        uint256 id = _post(BUDGET);
        _apply(id, AGENT);
        skip(2 days);
        core.claimRefund(id);
        assertEq(_bal(client), start);
        assertEq(core.applicants(id).length, 0);
        assertEq(stake.snapshotOf(AGENT, id), 0);
    }

    function test_ClaimRefund_Open_AfterExpiry_NoFee() public {
        uint256 start = _bal(client);
        uint256 evalStart = _bal(evalOwner);
        uint256 id = _open(BUDGET, AGENT);
        skip(2 days);
        core.claimRefund(id);
        assertEq(_bal(client), start);
        assertEq(_bal(evalOwner), evalStart);
        assertEq(stake.snapshotOf(AGENT, id), 0);
    }

    function test_ClaimRefund_Claimed_Expiry_BondSplit70_30() public {
        uint256 clientStart = _bal(client);
        uint256 provStart = _bal(provider);
        uint256 evalStart = _bal(evalOwner);
        uint256 id = _claimed(BUDGET, AGENT, provider);
        skip(2 days);
        core.claimRefund(id);
        assertTrue(_status(id) == Bonded.Status.Expired);
        // bond = 20e6 -> 14e6 to client, 6e6 to evaluator owner; provider forfeits it
        assertEq(_bal(client), clientStart + 14e6);
        assertEq(_bal(evalOwner), evalStart + 6e6);
        assertEq(_bal(provider), provStart - 20e6);
        assertEq(_bal(address(core)), 0);
        assertEq(_bal(address(bond)), 0);
        assertFalse(bond.locked(id));
    }

    function test_ClaimRefund_Submitted_GhostEvaluator_Split20_80() public {
        uint256 clientStart = _bal(client);
        uint256 provStart = _bal(provider);
        uint256 evalStart = _bal(evalOwner);
        uint256 id = _submitted(BUDGET, AGENT, provider);
        skip(WINDOW);
        vm.expectEmit(true, true, false, true, address(core));
        emit Bonded.EvaluatorRated(id, AGENT, 35);
        core.claimRefund(id);
        assertTrue(_status(id) == Bonded.Status.Expired);
        assertEq(_bal(provider), provStart + 20e6); // 20% of budget; bond returned
        assertEq(_bal(client), clientStart - 20e6); // gets 80% back
        assertEq(_bal(evalOwner), evalStart);
        assertTrue(core.rated(id));
        assertEq(stake.scoreOf(AGENT), 35);
        assertEq(_bal(address(core)), 0);
        assertEq(_bal(address(bond)), 0);
    }

    function test_Complete_AtExactResolveWindowBoundary_Succeeds() public {
        uint256 id = _submitted(BUDGET, AGENT, provider);
        skip(WINDOW);
        _complete(id);
        assertTrue(_status(id) == Bonded.Status.Completed);
    }
}
