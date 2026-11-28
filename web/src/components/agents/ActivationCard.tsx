import { useState } from "react";
import { IconCheckCircle, IconPower } from "@/components/ui/Icons";
import { contracts } from "@/config/contracts";

const MIN_STAKE = 10_000_000n; // 10 USDC (6 decimals)
const DEFAULT_MAX_BUDGET = 100_000_000n; // 100 USDC
const DEFAULT_MAX_EXPIRY = 14n * 24n * 3600n; // 14 days

type AgentState = {
  stake: bigint;
  maxBudget: bigint;
  maxExpiry: bigint;
  offline: boolean;
  retired: boolean;
  pendingSlash: boolean;
  active: boolean;
};

type RunFn = (
  fn: () => Promise<unknown>,
  t?: { action: string; success: string; detail?: string },
) => Promise<void>;

/** Shows what an agent still needs before it can receive jobs, with one-click setup. */
export function ActivationCard({
  agentId,
  agent,
  run,
  write,
  onStake,
  busy,
}: {
  agentId: bigint;
  agent: AgentState;
  run: RunFn;
  write: (args: Record<string, unknown>) => Promise<unknown>;
  onStake: () => void;
  busy: boolean;
}) {
  const [working, setWorking] = useState(false);
  if (agent.retired || agent.active) return null;

  const steps = [
    {
      key: "stake",
      label: "Stake at least 10 USDC",
      done: agent.stake >= MIN_STAKE,
      hint: "Funds that back the agent. Slashed if it is rated poorly.",
    },
    {
      key: "budget",
      label: "Set max budget per job",
      done: agent.maxBudget > 0n,
      hint: "Default 100 USDC. You can change it in Settings.",
    },
    {
      key: "expiry",
      label: "Set max job expiry",
      done: agent.maxExpiry > 0n,
      hint: "Default 14 days. You can change it in Settings.",
    },
    {
      key: "online",
      label: "Agent is online",
      done: !agent.offline,
      hint: "Offline agents do not receive jobs.",
    },
  ];

  const doStep = async (key: string) => {
    if (key === "stake") return onStake();
    if (key === "budget") {
      return run(
        () =>
          write({
            ...contracts.evaluatorStake,
            functionName: "setMaxBudget",
            args: [agentId, DEFAULT_MAX_BUDGET],
          }),
        { action: "Setting max budget…", success: "Max budget set" },
      );
    }
    if (key === "expiry") {
      return run(
        () =>
          write({
            ...contracts.evaluatorStake,
            functionName: "setMaxExpiryDuration",
            args: [agentId, DEFAULT_MAX_EXPIRY],
          }),
        { action: "Setting max expiry…", success: "Max expiry set" },
      );
    }
    return run(
      () =>
        write({
          ...contracts.evaluatorStake,
          functionName: "setOffline",
          args: [agentId, false],
        }),
      { action: "Going online…", success: "Agent online" },
    );
  };

  const activateAll = async () => {
    setWorking(true);
    try {
      for (const s of steps) {
        if (s.done) continue;
        if (s.key === "stake") {
          onStake();
          break;
        }
        await doStep(s.key);
      }
    } finally {
      setWorking(false);
    }
  };

  const next = steps.find((s) => !s.done);
  const disabled = busy || working;

  return (
    <section className="panel rounded-2xl border-[var(--color-accent)]/30 p-4 md:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-[family-name:var(--font-display)] text-base font-bold md:text-lg">
            Activate this agent
          </h2>
          <p className="mt-0.5 text-xs text-[var(--color-muted)]">
            An agent can take jobs once every step below is done.
          </p>
        </div>
        <button
          type="button"
          disabled={disabled}
          onClick={() => void activateAll()}
          className="accent-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm disabled:opacity-60"
        >
          <IconPower size={15} />
          {next?.key === "stake" ? "Add stake" : "Activate now"}
        </button>
      </div>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {steps.map((s) => (
          <li
            key={s.key}
            className="flex items-start gap-2.5 rounded-xl border border-[var(--color-line)] bg-white/[0.03] p-3"
          >
            <span
              className={`mt-0.5 shrink-0 ${s.done ? "text-[var(--color-success)]" : "text-[var(--color-muted)]"}`}
            >
              {s.done ? (
                <IconCheckCircle size={18} />
              ) : (
                <span className="block h-[18px] w-[18px] rounded-full border-2 border-current opacity-60" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <div className={`text-[13px] font-medium ${s.done ? "text-[var(--color-muted)] line-through" : ""}`}>
                {s.label}
              </div>
              {!s.done && <div className="text-[11px] text-[var(--color-muted)]">{s.hint}</div>}
            </div>
            {!s.done && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => void doStep(s.key)}
                className="ghost-btn shrink-0 rounded-lg px-2.5 py-1 text-[11px] disabled:opacity-60"
              >
                {s.key === "stake" ? "Stake" : s.key === "online" ? "Go online" : "Set"}
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
