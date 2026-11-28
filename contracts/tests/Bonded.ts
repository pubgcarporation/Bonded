import { ethers } from "hardhat";
import { time } from "@nomicfoundation/hardhat-network-helpers";
import { expect } from "chai";
import type { Signer } from "ethers";

const USDC = (n: number) => BigInt(n) * 1_000_000n;
const DAY = 24 * 60 * 60;

enum Status {
  Posted,
  AgentPending,
  Open,
  Claimed,
  Submitted,
  Completed,
  Rejected,
  Expired,
  Cancelled,
}

async function deployProtocol() {
  const [deployer, client, agent, provider, other] = await ethers.getSigners();

  const usdc = await (await ethers.getContractFactory("MockERC20")).deploy();
  const identity = await (await ethers.getContractFactory("MockIdentity")).deploy();
  const reputation = await (await ethers.getContractFactory("MockReputation")).deploy();

  const bond = await (await ethers.getContractFactory("ProviderBond")).deploy(await usdc.getAddress(), 2000);
  const stake = await (
    await ethers.getContractFactory("EvaluatorStake")
  ).deploy(
    await usdc.getAddress(),
    await identity.getAddress(),
    await reputation.getAddress(),
    deployer.address,
    USDC(10),
    USDC(5000),
    15_000,
    4,
    5,
    7 * DAY,
  );
  const core = await (
    await ethers.getContractFactory("Bonded")
  ).deploy(await usdc.getAddress(), await bond.getAddress(), await stake.getAddress(), 500);

  await bond.setCore(await core.getAddress());
  await stake.setCore(await core.getAddress());

  for (const s of [client, agent, provider, other]) {
    await usdc.mint(s.address, USDC(100_000));
    await usdc.connect(s).approve(await core.getAddress(), ethers.MaxUint256);
    await usdc.connect(s).approve(await bond.getAddress(), ethers.MaxUint256);
    await usdc.connect(s).approve(await stake.getAddress(), ethers.MaxUint256);
  }

  const agentId = 1n;
  await identity.mint(agentId, agent.address);
  await stake.connect(agent).stake(agentId, USDC(300));
  await stake.connect(agent).setMaxExpiryDuration(agentId, 30 * DAY);
  await stake.connect(agent).setMaxBudget(agentId, USDC(1000));

  return { deployer, client, agent, provider, other, usdc, identity, bond, stake, core, agentId };
}

async function expiryIn(seconds: number) {
  return BigInt((await time.latest()) + seconds);
}

async function openJob(core: any, client: Signer, agent: Signer, agentId: bigint, budget = USDC(100)) {
  const expiredAt = await expiryIn(2 * DAY);
  await core.connect(client).createJob(expiredAt, budget, "title", "desc");
  const jobId = await core.jobCount();
  await core.connect(agent).applyAsAgent(jobId, agentId);
  await core.connect(client).approveAgent(jobId, agentId);
  return jobId;
}

async function bondOf(core: any, jobId: bigint) {
  const bond = await ethers.getContractAt("ProviderBond", await core.providerBond());
  return bond.bondOf(jobId);
}

describe("Bonded", () => {
  it("happy path: apply → approve → claim → submit → complete → rate", async () => {
    const { client, agent, provider, usdc, core, agentId, stake } = await deployProtocol();
    const budget = USDC(100);
    const jobId = await openJob(core, client, agent, agentId, budget);

    const providerBefore = await usdc.balanceOf(provider.address);
    const agentBefore = await usdc.balanceOf(agent.address);

    await core.connect(provider).claimJob(jobId);
    expect((await core.jobs(jobId)).status).to.equal(Status.Claimed);
    expect(await bondOf(core, jobId)).to.equal(USDC(20));

    await core.connect(provider).submit(jobId, "work");
    await core.connect(agent).complete(jobId);

    expect((await core.jobs(jobId)).status).to.equal(Status.Completed);
    expect(await usdc.balanceOf(provider.address)).to.equal(providerBefore + USDC(95));
    expect(await usdc.balanceOf(agent.address)).to.equal(agentBefore + USDC(5));

    await core.connect(client).rateEvaluator(jobId, 8);
    expect(await stake.scoreOf(agentId)).to.equal(80n);
  });

  it("reject refunds client and pays agent fee from bond", async () => {
    const { client, agent, provider, usdc, core, agentId } = await deployProtocol();
    const jobId = await openJob(core, client, agent, agentId);
    const clientBefore = await usdc.balanceOf(client.address);
    const agentBefore = await usdc.balanceOf(agent.address);

    await core.connect(provider).claimJob(jobId);
    await core.connect(provider).submit(jobId, "bad");
    await core.connect(agent).reject(jobId);

    expect((await core.jobs(jobId)).status).to.equal(Status.Rejected);
    expect(await usdc.balanceOf(client.address)).to.equal(clientBefore + USDC(100) + USDC(15));
    expect(await usdc.balanceOf(agent.address)).to.equal(agentBefore + USDC(5));
  });

  it("cancel Posted returns full budget", async () => {
    const { client, usdc, core } = await deployProtocol();
    const before = await usdc.balanceOf(client.address);
    await core.connect(client).createJob(await expiryIn(2 * DAY), USDC(50), "x", "desc");
    const jobId = await core.jobCount();
    await core.connect(client).cancelJob(jobId);
    expect((await core.jobs(jobId)).status).to.equal(Status.Cancelled);
    expect(await usdc.balanceOf(client.address)).to.equal(before);
  });

  it("cancel Open pays 1% to agent", async () => {
    const { client, agent, usdc, core, agentId } = await deployProtocol();
    const jobId = await openJob(core, client, agent, agentId, USDC(100));
    const clientBefore = await usdc.balanceOf(client.address);
    const agentBefore = await usdc.balanceOf(agent.address);
    await core.connect(client).cancelJob(jobId);
    expect(await usdc.balanceOf(client.address)).to.equal(clientBefore + USDC(99));
    expect(await usdc.balanceOf(agent.address)).to.equal(agentBefore + USDC(1));
  });

  it("rejectAgent unlocks and returns job to Posted", async () => {
    const { client, agent, core, agentId, stake } = await deployProtocol();
    await core.connect(client).createJob(await expiryIn(2 * DAY), USDC(100), "x", "desc");
    const jobId = await core.jobCount();
    await core.connect(agent).applyAsAgent(jobId, agentId);
    expect((await core.jobs(jobId)).status).to.equal(Status.AgentPending);
    await core.connect(client).rejectAgent(jobId, agentId);
    expect((await core.jobs(jobId)).status).to.equal(Status.Posted);
    expect((await core.jobs(jobId)).agentId).to.equal(0n);
    expect(await stake.snapshotOf(agentId, jobId)).to.equal(0n);
  });

  it("approveAgent picks one applicant among many", async () => {
    const { client, agent, other, identity, stake, core, agentId } = await deployProtocol();
    const agentId2 = 2n;
    await identity.mint(agentId2, other.address);
    await stake.connect(other).stake(agentId2, USDC(300));
    await stake.connect(other).setMaxExpiryDuration(agentId2, 30 * DAY);
    await stake.connect(other).setMaxBudget(agentId2, USDC(1000));

    await core.connect(client).createJob(await expiryIn(2 * DAY), USDC(100), "x", "desc");
    const jobId = await core.jobCount();
    await core.connect(agent).applyAsAgent(jobId, agentId);
    await core.connect(other).applyAsAgent(jobId, agentId2);
    await core.connect(client).approveAgent(jobId, agentId2);

    expect((await core.jobs(jobId)).status).to.equal(Status.Open);
    expect((await core.jobs(jobId)).agentId).to.equal(agentId2);
    expect(await stake.snapshotOf(agentId, jobId)).to.equal(0n);
    expect(await stake.snapshotOf(agentId2, jobId)).to.equal(USDC(150));
  });

  it("blocks apply when free stake < 150% coverage", async () => {
    const { client, agent, core, agentId, stake } = await deployProtocol();
    const expiredAt = await expiryIn(2 * DAY);
    await core.connect(client).createJob(expiredAt, USDC(200), "a", "desc");
    const a = await core.jobCount();
    await core.connect(agent).applyAsAgent(a, agentId);
    await core.connect(client).createJob(expiredAt, USDC(200), "b", "desc");
    const b = await core.jobCount();
    await expect(core.connect(agent).applyAsAgent(b, agentId)).to.be.revertedWithCustomError(stake, "Understaked");
  });

  it("ghost path after resolve window", async () => {
    const { client, agent, provider, usdc, core, agentId } = await deployProtocol();
    const jobId = await openJob(core, client, agent, agentId);
    const clientBefore = await usdc.balanceOf(client.address);
    const providerBefore = await usdc.balanceOf(provider.address);

    await core.connect(provider).claimJob(jobId);
    await core.connect(provider).submit(jobId, "work");
    await time.increase(7 * DAY + 1);
    await core.claimRefund(jobId);

    expect((await core.jobs(jobId)).status).to.equal(Status.Expired);
    expect(await usdc.balanceOf(client.address)).to.equal(clientBefore + USDC(80));
    expect(await usdc.balanceOf(provider.address)).to.equal(providerBefore + USDC(20));
  });

  it("claimRefund on Claimed: client budget + 70% bond, agent 30% bond", async () => {
    const { client, agent, provider, usdc, core, agentId } = await deployProtocol();
    const jobId = await openJob(core, client, agent, agentId);
    await core.connect(provider).claimJob(jobId);

    const clientBefore = await usdc.balanceOf(client.address);
    const agentBefore = await usdc.balanceOf(agent.address);
    await time.increase(2 * DAY + 1);
    await core.claimRefund(jobId);

    expect((await core.jobs(jobId)).status).to.equal(Status.Expired);
    expect(await usdc.balanceOf(client.address)).to.equal(clientBefore + USDC(100) + USDC(14));
    expect(await usdc.balanceOf(agent.address)).to.equal(agentBefore + USDC(6));
  });

  it("complete after resolve window reverts; client/agent cannot claim", async () => {
    const { client, agent, provider, core, agentId } = await deployProtocol();
    const jobId = await openJob(core, client, agent, agentId);

    await expect(core.connect(client).claimJob(jobId)).to.be.revertedWithCustomError(core, "NotAuthorized");
    await expect(core.connect(agent).claimJob(jobId)).to.be.revertedWithCustomError(core, "NotAuthorized");

    await core.connect(provider).claimJob(jobId);
    await core.connect(provider).submit(jobId, "work");
    await time.increase(7 * DAY + 1);
    await expect(core.connect(agent).complete(jobId)).to.be.revertedWithCustomError(core, "ResolveWindowClosed");
  });

  it("ProviderBond bondRequired is 20%", async () => {
    const { bond } = await deployProtocol();
    expect(await bond.bondRequired(USDC(100))).to.equal(USDC(20));
  });
  describe("pull-payment credits", () => {
    it("failed payouts become credits and can be claimed later", async () => {
      const { client, agent, provider, usdc, core, bond, agentId } = await deployProtocol();
      const jobId = await openJob(core, client, agent, agentId);
      await core.connect(provider).claimJob(jobId);
      await core.connect(provider).submit(jobId, "work");

      await usdc.setBlocked(provider.address, true);
      await expect(core.connect(agent).complete(jobId))
        .to.emit(core, "CreditAdded")
        .withArgs(provider.address, USDC(95));
      expect((await core.jobs(jobId)).status).to.equal(Status.Completed);
      expect(await core.credits(provider.address)).to.equal(USDC(95));
      expect(await bond.credits(provider.address)).to.equal(USDC(20));

      // still blocked: the credit cannot be paid out yet, and nothing is lost
      await expect(core.connect(provider).claimCredit()).to.be.reverted;
      expect(await core.credits(provider.address)).to.equal(USDC(95));

      await usdc.setBlocked(provider.address, false);
      const before = await usdc.balanceOf(provider.address);
      await core.connect(provider).claimCredit();
      await bond.connect(provider).claimCredit();
      expect(await usdc.balanceOf(provider.address)).to.equal(before + USDC(95) + USDC(20));
      expect(await core.credits(provider.address)).to.equal(0n);
      expect(await bond.credits(provider.address)).to.equal(0n);
    });

    it("claimCredit reverts with ZeroCredit when nothing is owed", async () => {
      const { other, core, bond, stake } = await deployProtocol();
      await expect(core.connect(other).claimCredit()).to.be.revertedWithCustomError(core, "ZeroCredit");
      await expect(bond.connect(other).claimCredit()).to.be.revertedWithCustomError(bond, "ZeroCredit");
      await expect(stake.connect(other).claimCredit()).to.be.revertedWithCustomError(stake, "ZeroCredit");
    });

    it("a blocked client does not stop the agent from resolving a rejection", async () => {
      const { client, agent, provider, usdc, core, agentId } = await deployProtocol();
      const jobId = await openJob(core, client, agent, agentId);
      await core.connect(provider).claimJob(jobId);
      await core.connect(provider).submit(jobId, "bad");
      await usdc.setBlocked(client.address, true);
      await core.connect(agent).reject(jobId);
      expect((await core.jobs(jobId)).status).to.equal(Status.Rejected);
      expect(await core.credits(client.address)).to.equal(USDC(100) + USDC(15));
    });
  });

  describe("wiring and access control", () => {
    it("rejects a core deployed with a different token than its modules", async () => {
      const { bond, stake, core } = await deployProtocol();
      const otherToken = await (await ethers.getContractFactory("MockERC20")).deploy();
      await expect(
        (await ethers.getContractFactory("Bonded")).deploy(
          await otherToken.getAddress(),
          await bond.getAddress(),
          await stake.getAddress(),
          500,
        ),
      ).to.be.revertedWithCustomError(core, "TokenMismatch");
    });

    it("setCore is one-shot and owner-only", async () => {
      const { deployer, other, bond, stake } = await deployProtocol();
      await expect(bond.setCore(deployer.address)).to.be.revertedWithCustomError(bond, "CoreAlreadySet");
      await expect(stake.setCore(deployer.address)).to.be.revertedWithCustomError(stake, "CoreAlreadySet");
      await expect(bond.connect(other).setCore(other.address)).to.be.revertedWithCustomError(bond, "NotOwner");
    });

    it("only the core can lock or release bonds and drive stake hooks", async () => {
      const { other, bond, stake, agentId } = await deployProtocol();
      await expect(bond.connect(other).lock(1, other.address, USDC(100))).to.be.revertedWithCustomError(bond, "NotCore");
      await expect(bond.connect(other).release(1, other.address)).to.be.revertedWithCustomError(bond, "NotCore");
      await expect(stake.connect(other).onAssigned(agentId, 1, USDC(100))).to.be.revertedWithCustomError(stake, "NotCore");
      await expect(stake.connect(other).applyRating(agentId, 100, USDC(100))).to.be.revertedWithCustomError(stake, "NotCore");
    });

    it("only the stake contract can call cancelOpenJobs", async () => {
      const { other, core, agentId } = await deployProtocol();
      await expect(core.connect(other).cancelOpenJobs(agentId)).to.be.revertedWithCustomError(core, "NotAuthorized");
    });
  });

  describe("evaluator stake", () => {
    it("lets an agent withdraw free stake but not below the minimum", async () => {
      const { agent, usdc, stake, agentId } = await deployProtocol();
      const before = await usdc.balanceOf(agent.address);
      await stake.connect(agent).withdraw(agentId, USDC(100));
      expect(await usdc.balanceOf(agent.address)).to.equal(before + USDC(100));
      await expect(stake.connect(agent).withdraw(agentId, USDC(195))).to.be.revertedWithCustomError(stake, "BelowMinStake");
    });

    it("locks stake that covers an assigned job", async () => {
      const { client, agent, core, stake, agentId } = await deployProtocol();
      await core.connect(client).createJob(await expiryIn(2 * DAY), USDC(100), "x", "desc");
      await core.connect(agent).applyAsAgent(await core.jobCount(), agentId);
      await expect(stake.connect(agent).withdraw(agentId, USDC(151))).to.be.revertedWithCustomError(stake, "StakeLocked");
      await stake.connect(agent).withdraw(agentId, USDC(150));
    });

    it("only the agent NFT owner can stake and configure", async () => {
      const { other, stake, agentId } = await deployProtocol();
      await expect(stake.connect(other).stake(agentId, USDC(10))).to.be.revertedWithCustomError(stake, "NotOwnerOfAgent");
      await expect(stake.connect(other).setMaxBudget(agentId, USDC(1))).to.be.revertedWithCustomError(stake, "NotOwnerOfAgent");
    });

    it("an offline agent cannot take new jobs", async () => {
      const { client, agent, core, stake, agentId } = await deployProtocol();
      await stake.connect(agent).setOffline(agentId, true);
      await core.connect(client).createJob(await expiryIn(2 * DAY), USDC(100), "x", "desc");
      await expect(core.connect(agent).applyAsAgent(await core.jobCount(), agentId)).to.be.revertedWithCustomError(
        core,
        "EvaluatorInactive",
      );
    });
  });

  describe("ratings and slashing", () => {
    it("rating window closes and a job can only be rated once", async () => {
      const { client, agent, provider, core, agentId } = await deployProtocol();
      const jobId = await openJob(core, client, agent, agentId);
      await core.connect(provider).claimJob(jobId);
      await core.connect(provider).submit(jobId, "work");
      await core.connect(agent).complete(jobId);
      await core.connect(client).rateEvaluator(jobId, 9);
      await expect(core.connect(client).rateEvaluator(jobId, 9)).to.be.revertedWithCustomError(core, "AlreadyRated");

      const second = await openJob(core, client, agent, agentId);
      await core.connect(provider).claimJob(second);
      await core.connect(provider).submit(second, "work");
      await core.connect(agent).complete(second);
      await time.increase(7 * DAY + 1);
      await expect(core.connect(client).rateEvaluator(second, 9)).to.be.revertedWithCustomError(core, "RatingWindowClosed");
    });

    it("only the client can rate, and scores above 10 revert", async () => {
      const { client, agent, provider, other, core, agentId } = await deployProtocol();
      const jobId = await openJob(core, client, agent, agentId);
      await core.connect(provider).claimJob(jobId);
      await core.connect(provider).submit(jobId, "work");
      await core.connect(agent).complete(jobId);
      await expect(core.connect(other).rateEvaluator(jobId, 5)).to.be.revertedWithCustomError(core, "NotAuthorized");
      await expect(core.connect(client).rateEvaluator(jobId, 11)).to.be.revertedWithCustomError(core, "BadScore");
    });

    it("five zero ratings slash the agent to the treasury after the lock expires", async () => {
      const { deployer, client, agent, provider, usdc, core, stake, agentId } = await deployProtocol();
      for (let i = 0; i < 5; i++) {
        const jobId = await openJob(core, client, agent, agentId, USDC(10));
        await core.connect(provider).claimJob(jobId);
        await core.connect(provider).submit(jobId, "work");
        await core.connect(agent).complete(jobId);
        await core.connect(client).rateEvaluator(jobId, 0);
      }
      expect(await stake.isActive(agentId)).to.equal(false);
      expect(await stake.isRetired(agentId)).to.equal(false);

      await time.increase(7 * DAY + 1);
      const treasuryBefore = await usdc.balanceOf(deployer.address);
      const agentBefore = await usdc.balanceOf(agent.address);
      await expect(stake.finalizePendingSlash(agentId))
        .to.emit(stake, "Slashed")
        .withArgs(agentId, agent.address, USDC(75));

      expect(await stake.isRetired(agentId)).to.equal(true);
      expect(await usdc.balanceOf(deployer.address)).to.equal(treasuryBefore + USDC(75));
      expect(await usdc.balanceOf(agent.address)).to.equal(agentBefore + USDC(225));
    });
  });

  describe("job creation and lifecycle guards", () => {
    it("validates expiry, budget and title", async () => {
      const { client, core } = await deployProtocol();
      await expect(core.connect(client).createJob(await expiryIn(60), USDC(10), "x", "d")).to.be.revertedWithCustomError(core, "BadExpiry");
      await expect(core.connect(client).createJob(await expiryIn(31 * DAY), USDC(10), "x", "d")).to.be.revertedWithCustomError(core, "ExpiryTooLong");
      await expect(core.connect(client).createJob(await expiryIn(2 * DAY), 0, "x", "d")).to.be.revertedWithCustomError(core, "ZeroBudget");
      await expect(core.connect(client).createJob(await expiryIn(2 * DAY), USDC(10), "", "d")).to.be.revertedWithCustomError(core, "EmptyTitle");
    });

    it("blocks apply when the job budget exceeds the agent's max budget", async () => {
      const { client, agent, core, agentId } = await deployProtocol();
      await core.connect(client).createJob(await expiryIn(2 * DAY), USDC(1001), "big", "d");
      await expect(core.connect(agent).applyAsAgent(await core.jobCount(), agentId)).to.be.revertedWithCustomError(core, "BudgetTooHigh");
    });

    it("the client cannot apply as an agent, and only the client approves", async () => {
      const { client, agent, other, core, agentId, identity } = await deployProtocol();
      await core.connect(client).createJob(await expiryIn(2 * DAY), USDC(100), "x", "d");
      const jobId = await core.jobCount();
      await core.connect(agent).applyAsAgent(jobId, agentId);
      await expect(core.connect(other).approveAgent(jobId, agentId)).to.be.revertedWithCustomError(core, "NotAuthorized");
      await identity.mint(7n, client.address);
      await expect(core.connect(client).applyAsAgent(jobId, 7n)).to.be.revertedWithCustomError(core, "NotAuthorized");
    });

    it("submit needs the provider, a non-empty submission and the right status", async () => {
      const { client, agent, provider, other, core, agentId } = await deployProtocol();
      const jobId = await openJob(core, client, agent, agentId);
      await expect(core.connect(provider).submit(jobId, "x")).to.be.revertedWithCustomError(core, "WrongStatus");
      await core.connect(provider).claimJob(jobId);
      await expect(core.connect(other).submit(jobId, "x")).to.be.revertedWithCustomError(core, "NotAuthorized");
      await expect(core.connect(provider).submit(jobId, "")).to.be.revertedWithCustomError(core, "EmptySubmission");
    });

    it("claimRefund before expiry reverts, and refunds a Posted job after it", async () => {
      const { client, usdc, core } = await deployProtocol();
      const before = await usdc.balanceOf(client.address);
      await core.connect(client).createJob(await expiryIn(2 * DAY), USDC(40), "x", "d");
      const jobId = await core.jobCount();
      await expect(core.claimRefund(jobId)).to.be.revertedWithCustomError(core, "NotExpired");
      await time.increase(2 * DAY + 1);
      await core.claimRefund(jobId);
      expect(await usdc.balanceOf(client.address)).to.equal(before);
      expect((await core.jobs(jobId)).status).to.equal(Status.Expired);
    });
  });
});
