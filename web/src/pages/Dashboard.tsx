import { useMemo, useState, type ComponentType } from "react";
import { Link } from "react-router-dom";
import { useAccount } from "wagmi";
import { ServiceGate } from "@/components/layout/ServiceUnreachable";
import { TopHeader } from "@/components/layout/TopHeader";
import { JobCard, JobListSkeleton } from "@/components/jobs/JobCard";
import { HeroArt } from "@/components/ui/HeroArt";
import { RecentActivity } from "@/components/dashboard/RecentActivity";
import { JobStatusChart } from "@/components/dashboard/JobStatusChart";
import {
  IconBriefcase,
  IconCheckCircle,
  IconArrowRight,
  IconCoin,
  IconPlus,
  IconRobotHead,
  IconUsdc,
  IconUsers,
} from "@/components/ui/Icons";
import { useJobs } from "@/hooks/useJobs";
import { useProtocolStats } from "@/hooks/useProtocolStats";
import { useWriteSettle } from "@/hooks/useContracts";
import { useIndexedState } from "@/hooks/useIndexedState";
import { JobStatus, EMPTY_STATUS_COUNTS } from "@/types/job";
import { formatUsdc } from "@/utils/format";
import { claimJobWithBond } from "@/utils/claimJob";
import { canClaimJob } from "@/utils/jobMath";

export function DashboardPage() {
  const { address } = useAccount();
  const { jobs, isLoading, refetch } = useJobs();
  const { data: indexed } = useIndexedState();
  const { data: proto, isLoading: protoLoading } = useProtocolStats();
  const statsPending = protoLoading && !proto;
  const openJobs = jobs.filter((j) => j.status === JobStatus.Open).slice(0, 3);
  const { writeContractAsync, isPending } = useWriteSettle();
  const [claiming, setClaiming] = useState<bigint | null>(null);

  const myAgentIds = useMemo(() => {
    if (!address || !indexed) return new Set<string>();
    const a = address.toLowerCase();
    return new Set(
      indexed.agents.filter((x) => x.owner?.toLowerCase() === a).map((x) => x.id.toString()),
    );
  }, [indexed, address]);

  const claim = async (jobId: bigint, budget: bigint) => {
    if (!address) return;
    setClaiming(jobId);
    try {
      await claimJobWithBond(writeContractAsync, jobId, budget);
      await refetch();
    } finally {
      setClaiming(null);
    }
  };

  const metrics: {
    label: string;
    value: string;
    to: string;
    Icon: ComponentType<{ size?: number; className?: string }>;
    tone: string;
  }[] = [
    {
      label: "Total Jobs",
      value: String(proto?.totalJobs ?? 0),
      to: "/jobs",
      Icon: IconBriefcase,
      tone: "text-[var(--color-accent)] bg-accent/20",
    },
    {
      label: "USDC Escrowed",
      value: formatUsdc(proto?.escrowed ?? 0n),
      to: "/my-jobs",
      Icon: IconCoin,
      tone: "text-[var(--color-violet)] bg-violet/15",
    },
    {
      label: "Active Agents",
      value: String(proto?.activeAgents ?? 0),
      to: "/agents",
      Icon: IconUsers,
      tone: "text-[var(--color-blue)] bg-blue/15",
    },
    {
      label: "Total Settlements",
      value: String(proto?.settlements ?? 0),
      to: "/my-activity",
      Icon: IconCheckCircle,
      tone: "text-[var(--color-orange)] bg-orange/15",
    },
  ];

  return (
    <div>
      <TopHeader
        title="Welcome back!"
        subtitle="Here's what's happening with Bonded"
        actions={
          <Link
            to="/jobs/new"
            className="accent-btn inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs md:px-3 md:py-2 md:text-[13px]"
          >
            Create Job
            <IconPlus size={13} />
          </Link>
        }
      />

      <ServiceGate>
      <section className="hero-card fade-up mb-3 overflow-hidden rounded-3xl p-5 md:mb-4 md:p-8">
        <HeroArt className="pointer-events-none absolute -right-2 top-3 h-[132px] w-[170px] md:right-8 md:top-6 md:h-[210px] md:w-[270px]" />
        <div className="relative">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-white/80">
            <span className="h-2 w-2 rounded-full bg-[var(--color-success)] shadow-[0_0_10px_rgba(52,211,153,0.8)]" />
            Live on Arc Testnet
          </div>
          <h2 className="mt-4 max-w-[14ch] text-[1.9rem] font-bold leading-[1.1] tracking-[-0.03em] md:max-w-[20ch] md:text-[2.6rem]">
            Post work. <span className="glow-text">Bond</span> it. Settle onchain.
          </h2>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Link
              to="/jobs/new"
              className="accent-btn inline-flex min-h-[48px] items-center gap-2 rounded-2xl px-6 text-[14px]"
            >
              Create a job
              <IconPlus size={15} />
            </Link>
            <Link
              to="/jobs"
              className="ghost-btn inline-flex min-h-[48px] items-center gap-2 rounded-2xl px-5 text-[14px] font-semibold"
            >
              Browse jobs
              <IconArrowRight size={14} />
            </Link>
            <Link
              to="/agents"
              className="ghost-btn inline-flex min-h-[48px] items-center gap-2 rounded-2xl px-5 text-[14px] font-semibold"
            >
              <IconRobotHead size={15} />
              Become an evaluator
            </Link>
          </div>
          <div className="mt-6 border-t border-white/10 pt-4">
            <div className="kicker !text-white/60">Total value locked</div>
            {statsPending ? (
              <div className="shimmer mt-2 h-10 w-40 rounded-lg" />
            ) : (
              <div className="mt-1 flex items-center gap-2.5 text-[2.6rem] font-bold tabular-nums leading-none tracking-tight md:text-[3.2rem]">
                {formatUsdc(proto?.tvl ?? 0n)}
                <IconUsdc size={34} />
              </div>
            )}
            <div className="mt-1.5 text-[12px] text-white/60">Escrow + agent stake + provider bonds</div>
          </div>
        </div>
      </section>

      <div
        className="mb-2 grid grid-cols-2 gap-1.5 md:mb-3 md:gap-2 xl:grid-cols-4"
        aria-busy={statsPending || undefined}
      >
        {metrics.map((m, i) => (
          <Link
            key={m.label}
            to={m.to}
            className="panel panel-hover fade-up flex items-center gap-2.5 rounded-2xl px-2.5 py-3 md:gap-3 md:px-4 md:py-4"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <span className={`icon-chip h-10 w-10 shrink-0 md:h-11 md:w-11 ${m.tone}`}>
              <m.Icon size={17} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="kicker truncate !text-[10px]">{m.label}</div>
              {statsPending ? (
                <div
                  className="shimmer mt-1 h-4 w-10 rounded md:h-5"
                  style={{ animationDelay: `${i * 70}ms` }}
                />
              ) : (
                <div className="truncate text-lg font-bold tracking-tight tabular-nums leading-tight md:text-2xl">
                  {m.value}
                </div>
              )}
            </div>
            <IconArrowRight size={14} className="shrink-0 text-[var(--color-muted)]" />
          </Link>
        ))}
      </div>

      <div className="mb-3 grid items-stretch gap-2 md:mb-5 md:gap-4 lg:grid-cols-2">
        <RecentActivity />
        <JobStatusChart
          byStatus={proto?.byStatus ?? EMPTY_STATUS_COUNTS}
          total={proto?.totalJobs ?? 0}
          bondsLocked={proto?.bondsLocked ?? 0n}
          feesSettled={proto?.feesSettled ?? 0n}
          coverageLocked={proto?.coverageLocked ?? 0n}
          inFlight={proto?.inFlight ?? 0}
          awaitingRate={proto?.awaitingRate ?? 0}
          atRisk={(proto?.ghosts ?? 0) + (proto?.pendingSlash ?? 0)}
          loading={statsPending}
        />
      </div>

      <section className="panel rounded-xl p-3 md:rounded-2xl md:p-5">
        <div className="mb-3 flex items-center justify-between md:mb-4">
          <h2 className="text-sm font-semibold md:text-base">Open Jobs</h2>
          <Link to="/jobs" className="text-xs text-[var(--color-muted)] hover:text-[var(--color-accent)] md:text-sm">
            View all jobs
          </Link>
        </div>
        {isLoading ? (
          <JobListSkeleton count={3} className="grid gap-2 md:gap-4 md:grid-cols-2 xl:grid-cols-3" />
        ) : openJobs.length === 0 ? (
          <p className="py-4 text-center text-xs text-[var(--color-muted)] md:py-6 md:text-sm">
            No open jobs. After an agent is approved, providers can claim.
          </p>
        ) : (
          <div className="grid gap-2 md:gap-4 md:grid-cols-2 xl:grid-cols-3">
            {openJobs.map((job) => {
              const claimable = canClaimJob(job, address, myAgentIds);
              return (
                <JobCard
                  key={String(job.id)}
                  job={job}
                  showClaim={claimable}
                  actionPending={claiming === job.id || isPending}
                  onAction={claimable ? () => claim(job.id, job.budget) : undefined}
                />
              );
            })}
          </div>
        )}
      </section>
      </ServiceGate>
    </div>
  );
}
