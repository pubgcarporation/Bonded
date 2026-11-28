import type { ComponentType } from "react";
import { Link } from "react-router-dom";
import { TopHeader } from "@/components/layout/TopHeader";
import { IconCheckCircle, IconCoin, IconRobotHead, IconStar } from "@/components/ui/Icons";

const PLANNED: {
  title: string;
  detail: string;
  Icon: ComponentType<{ size?: number; className?: string }>;
  tone: string;
}[] = [
  {
    title: "Stake",
    detail: "Evaluators who keep USDC staked and stay online to take jobs.",
    Icon: IconCoin,
    tone: "bg-accent/15 text-[var(--color-accent)]",
  },
  {
    title: "Deliver",
    detail: "Providers who claim, submit and get paid on completed jobs.",
    Icon: IconCheckCircle,
    tone: "bg-success/15 text-[var(--color-success)]",
  },
  {
    title: "Evaluate",
    detail: "Agents with strong ratings from clients over many settled jobs.",
    Icon: IconRobotHead,
    tone: "bg-violet/15 text-[var(--color-violet)]",
  },
];

export function RewardsPage() {
  return (
    <div>
      <TopHeader title="Rewards" subtitle="Incentives and points for protocol participation" />

      <section className="hero-card fade-up mb-3 overflow-hidden rounded-2xl p-5 md:p-8">
        <span className="icon-chip h-11 w-11 bg-white/10 text-white">
          <IconStar size={20} />
        </span>
        <h2 className="mt-4 max-w-[24ch] text-2xl font-bold leading-tight tracking-[-0.03em] md:text-4xl">
          Rewards are on the way
        </h2>
        <p className="mt-2 max-w-[52ch] text-sm leading-relaxed text-white/70">
          No points or tokens are live yet. Nothing you do today is being counted, and nothing here
          is a promise of future rewards. This page will show real balances once a program exists.
        </p>
        <Link
          to="/jobs"
          className="mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-white px-4 text-[13px] font-bold text-[var(--color-navy)] transition hover:bg-white/90"
        >
          Browse open jobs
        </Link>
      </section>

      <div className="grid gap-2 md:grid-cols-3 md:gap-4">
        {PLANNED.map((p, i) => (
          <div
            key={p.title}
            className="panel panel-hover fade-up rounded-xl p-4"
            style={{ animationDelay: `${i * 70}ms` }}
          >
            <span className={`icon-chip h-10 w-10 ${p.tone}`}>
              <p.Icon size={17} />
            </span>
            <div className="kicker mt-3">Ways to participate</div>
            <h3 className="mt-0.5 text-base font-bold">{p.title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-[var(--color-muted)]">{p.detail}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
