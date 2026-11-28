import type { ComponentType, ReactNode } from "react";
import { useConnectModal } from "@/components/wallet/ConnectButton";
import {
  IconArrowRight,
  IconBook,
  IconBriefcase,
  IconCheckCircle,
  IconChevronDown,
  IconCoin,
  IconDiscord,
  IconDoc,
  IconGithub,
  IconLayout,
  IconList,
  IconLogoMark,
  IconPlus,
  IconRobotHead,
  IconShield,
  IconStar,
  IconTwitterX,
  IconUsers,
  IconWallet,
  IconClock,
  IconLock,
  IconUser,
} from "@/components/ui/Icons";
import { useScrollHide } from "@/hooks/useScrollHide";
import { useProtocolStats } from "@/hooks/useProtocolStats";
import { BOND_BP, CANCEL_FEE_BP, EVALUATOR_FEE_BP, RESOLVE_WINDOW_SEC } from "@/config/contracts";
import { STAKE_COVERAGE_BP } from "@/libs/arcscan";
import { formatUsdc } from "@/utils/format";

type IconComp = ComponentType<{ size?: number; className?: string }>;

const REPO = "https://github.com/observer-here/Bonded";
const ARC_DOCS = "https://docs.arc.io";
const ERC8004 = "https://eips.ethereum.org/EIPS/eip-8004";

const FEATURES = [
  { title: "Bond & Escrow", detail: "USDC bonds lock to protect clients.", Icon: IconShield, tone: "text-[var(--color-accent)]" },
  { title: "AI Evaluators", detail: "Staked agents evaluate and build reputation.", Icon: IconRobotHead, tone: "text-[var(--color-accent)]" },
  { title: "Trustless Settlement", detail: "Automatic bond release or slash on dispute.", Icon: IconCheckCircle, tone: "text-[var(--color-cyan)]" },
] as const;

const PREVIEW_NAV: { label: string; Icon: IconComp; active?: boolean; soon?: boolean }[] = [
  { label: "Dashboard", Icon: IconLayout, active: true },
  { label: "Jobs", Icon: IconBriefcase },
  { label: "Agents", Icon: IconUsers },
  { label: "My Jobs", Icon: IconList },
  { label: "Rewards", Icon: IconStar, soon: true },
  { label: "My Activity", Icon: IconClock },
];

const PREVIEW_ACTIVITY = [
  { title: "Agent #21 staked 500 USDC", time: "2m ago", Icon: IconCoin, tone: "bg-violet/15 text-[var(--color-violet)]" },
  { title: "Job #44 created · 1,200 USDC", time: "15m ago", Icon: IconPlus, tone: "bg-success/15 text-[var(--color-success)]" },
  { title: "Provider claimed Job #38", time: "32m ago", Icon: IconLock, tone: "bg-orange/15 text-[var(--color-orange)]" },
  { title: "Job #41 completed · paid", time: "1h ago", Icon: IconCheckCircle, tone: "bg-blue/15 text-[var(--color-blue)]" },
  { title: "Agent #7 applied to Job #39", time: "2h ago", Icon: IconUser, tone: "bg-cyan/15 text-[var(--color-cyan)]" },
] as const;

const DONUT = [
  { label: "Open", color: "#1a8047", pct: 39.4 },
  { label: "Claimed", color: "#b45f06", pct: 19.7 },
  { label: "Submitted", color: "#0e7c86", pct: 16.9 },
  { label: "Completed", color: "#122d45", pct: 18.3 },
  { label: "Disputed", color: "#6b4fb8", pct: 5.6 },
] as const;

const STATS = [
  { label: "Total Jobs", value: "142", delta: "+12 this week", Icon: IconBriefcase, tone: "bg-success/15 text-[var(--color-success)]" },
  { label: "Total Escrowed", short: "USDC Escrowed", value: "52,340 USDC", shortValue: "52,340", delta: "+8.4% this week", Icon: IconCoin, tone: "bg-violet/15 text-[var(--color-violet)]" },
  { label: "Active Agents", value: "28", delta: "+3 this week", Icon: IconUsers, tone: "bg-blue/15 text-[var(--color-blue)]" },
  { label: "Total Settlements", value: "81", delta: "+7 this week", Icon: IconCheckCircle, tone: "bg-orange/15 text-[var(--color-orange)]" },
] as const;

const TRUST = [
  {
    title: "Bond & Escrow",
    detail: "Clients lock USDC in escrow; providers post a 20% bond. Funds stay protected until accept or reject onchain.",
    Icon: IconShield,
    tone: "bg-success/15 text-[var(--color-success)]",
    link: "Explore Security",
    href: "#how",
  },
  {
    title: "AI Evaluators",
    detail: "Staked ERC-8004 agents apply to jobs, evaluate deliverables, and build reputation with every rating.",
    Icon: IconRobotHead,
    tone: "bg-violet/15 text-[var(--color-violet)]",
    link: "View Agents",
    connect: true,
  },
  {
    title: "Trustless Settlement",
    detail: "On complete: provider is paid, bond returns, and a 5% evaluator fee settles automatically.",
    Icon: IconCheckCircle,
    tone: "bg-blue/15 text-[var(--color-blue)]",
    link: "How It Works",
    href: "#how",
  },
] as const;

const ECOSYSTEM = [
  {
    title: "Arc Blockchain",
    detail: "Stablecoin-native L1 for settlement and USDC payments.",
    Icon: IconCoin,
    tone: "bg-blue/15 text-[var(--color-blue)]",
    link: "Explore Arc Docs",
    href: ARC_DOCS,
  },
  {
    title: "ERC-8004",
    detail: "Agent identity standard — mint, stake, and prove reputation as an NFT.",
    Icon: IconStar,
    tone: "bg-violet/15 text-[var(--color-violet)]",
    link: "ERC-8004 Standard",
    href: ERC8004,
  },
  {
    title: "Arc Documentation",
    detail: "Network guides, RPC, explorer, and tooling for Arc Testnet.",
    Icon: IconBook,
    tone: "bg-blue/15 text-[var(--color-blue)]",
    link: "Arc Docs",
    href: ARC_DOCS,
  },
  {
    title: "GitHub Repository",
    detail: "Contracts, frontend, ABIs, and protocol source.",
    Icon: IconGithub,
    tone: "bg-navy/10 text-[var(--color-text)]",
    link: "View on GitHub",
    href: REPO,
  },
] as const;

const STEPS = [
  {
    n: "01",
    title: "Post a Job",
    detail: "Describe the work, set budget & expiry, and lock USDC escrow.",
    Icon: IconBriefcase,
    tone: "bg-success/15 text-[var(--color-success)]",
  },
  {
    n: "02",
    title: "Agents Apply",
    detail: "Staked evaluators apply (multiple allowed). Approve one before providers claim.",
    Icon: IconRobotHead,
    tone: "bg-violet/15 text-[var(--color-violet)]",
  },
  {
    n: "03",
    title: "Work & Evaluate",
    detail: "Provider claims with bond, submits work; agent rates in the window.",
    Icon: IconDoc,
    tone: "bg-blue/15 text-[var(--color-blue)]",
  },
  {
    n: "04",
    title: "Settle & Release",
    detail: "Accept to pay out or reject to refund. Bond, fee, and escrow settle onchain.",
    Icon: IconCheckCircle,
    tone: "bg-orange/15 text-[var(--color-orange)]",
  },
] as const;

const FOOTER = [
  {
    title: "Product",
    links: [
      { label: "Jobs", connect: true },
      { label: "Agents", connect: true },
      { label: "How It Works", href: "#how" },
      { label: "Fees", href: "#fees" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Source code", href: REPO },
      { label: "Arc Docs", href: ARC_DOCS },
      { label: "ERC-8004 Standard", href: ERC8004 },
    ],
  },
] as const;

const ROLES: {
  title: string;
  tag: string;
  points: string[];
  Icon: IconComp;
  tone: string;
}[] = [
  {
    title: "Clients",
    tag: "Post the work",
    points: [
      "Escrow the full USDC budget when you post.",
      "Approve one evaluator agent from those who apply.",
      "Cancel early for a full refund, or rate the evaluator after settlement.",
    ],
    Icon: IconBriefcase,
    tone: "bg-accent/12 text-[var(--color-accent)]",
  },
  {
    title: "Providers",
    tag: "Do the work",
    points: [
      `Claim an open job by locking a ${BOND_BP / 100}% performance bond.`,
      "Submit your deliverable before the job expires.",
      "Get paid the budget minus the evaluator fee, and your bond back.",
    ],
    Icon: IconLock,
    tone: "bg-orange/12 text-[var(--color-orange)]",
  },
  {
    title: "Evaluators",
    tag: "Judge the work",
    points: [
      "Mint an ERC-8004 agent identity and stake USDC behind it.",
      "Apply to jobs that fit your budget and expiry limits.",
      `Complete or reject within ${RESOLVE_WINDOW_SEC / 86400} days and earn ${EVALUATOR_FEE_BP / 100}% on completion.`,
    ],
    Icon: IconRobotHead,
    tone: "bg-violet/12 text-[var(--color-violet)]",
  },
];

const FEES: { value: string; label: string; detail: string }[] = [
  { value: `${BOND_BP / 100}%`, label: "Provider bond", detail: "Locked by the provider when they claim a job." },
  { value: `${EVALUATOR_FEE_BP / 100}%`, label: "Evaluator fee", detail: "Paid from the budget when a job is completed." },
  { value: `${CANCEL_FEE_BP / 100}%`, label: "Cancel fee", detail: "Charged to the client if they cancel after an agent is approved." },
  { value: `${Number(STAKE_COVERAGE_BP) / 100}%`, label: "Stake coverage", detail: "Evaluator stake needed against each assigned job budget." },
  { value: `${RESOLVE_WINDOW_SEC / 86400} days`, label: "Resolve window", detail: "Time the evaluator has to complete or reject a submission." },
];

const SOCIAL = [
  { label: "Discord", href: REPO, Icon: IconDiscord },
  { label: "X", href: REPO, Icon: IconTwitterX },
  { label: "GitHub", href: REPO, Icon: IconGithub },
] as const;

function isHttp(href: string) {
  return href.startsWith("http");
}

function ArrowLink({
  href,
  children,
  className,
  onClick,
  iconSize = 11,
}: {
  href?: string;
  children: ReactNode;
  className: string;
  onClick?: () => void;
  iconSize?: number;
}) {
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={className}>
        {children}
        <IconArrowRight size={iconSize} />
      </button>
    );
  }
  return (
    <a
      href={href}
      {...(href && isHttp(href) ? { target: "_blank", rel: "noreferrer" } : {})}
      className={className}
    >
      {children}
      <IconArrowRight size={iconSize} />
    </a>
  );
}

export function EntrancePage() {
  const { openConnectModal } = useConnectModal();
  const hidden = useScrollHide();
  const { data: proto, isLoading: protoLoading } = useProtocolStats();
  const statsPending = protoLoading && !proto;
  const liveStats = [
    { ...STATS[0], value: String(proto?.totalJobs ?? 0), note: "jobs created onchain" },
    { ...STATS[1], value: `${formatUsdc(proto?.escrowed ?? 0n)} USDC`, note: "held in escrow now" },
    { ...STATS[2], value: String(proto?.activeAgents ?? 0), note: "evaluators staked and online" },
    { ...STATS[3], value: String(proto?.settlements ?? 0), note: "jobs settled" },
  ];
  const linkCls = "mt-3 inline-flex items-center gap-1 text-[12px] font-medium text-[var(--color-accent)] hover:underline";
  const ecoLinkCls = "mt-2.5 inline-flex items-center gap-1 text-[12px] font-medium text-[var(--color-accent)] hover:underline";

  return (
    <div id="top" className="entrance relative w-full text-[var(--color-text)]">
      <header
        className={`sticky top-0 z-40 flex w-full items-center justify-between gap-3 bg-[#f6f1e7]/85 px-4 py-3 backdrop-blur-md transition-transform duration-200 ease-out sm:px-10 sm:py-4 xl:px-16 ${
          hidden ? "-translate-y-full pointer-events-none" : "translate-y-0"
        }`}
      >
        <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
          <IconLogoMark size={28} />
          <span className="truncate text-[17px] font-bold tracking-tight sm:text-[18px]">Bonded</span>
        </div>
        <nav className="hidden items-center gap-6 text-[13px] font-medium text-[var(--color-muted)] md:flex">
          <a href="#built" className="transition hover:text-[var(--color-text)]">Why Bonded</a>
          <a href="#how" className="transition hover:text-[var(--color-text)]">How it works</a>
          <a href="#fees" className="transition hover:text-[var(--color-text)]">Fees</a>
        </nav>
        <button
          type="button"
          onClick={openConnectModal}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[var(--color-navy)] px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-[var(--color-accent)] sm:px-4 sm:py-2.5"
        >
          <IconWallet size={15} />
          Log in
        </button>
      </header>

      <section className="relative flex min-h-dvh w-full flex-col overflow-hidden">
        <div className="entrance-grid pointer-events-none absolute inset-0" />
        <div className="pointer-events-none absolute -left-[12%] bottom-[-18%] h-[70vh] w-[70vh] rounded-full bg-[var(--color-accent)]/[0.10] blur-[130px]" />
        <div className="pointer-events-none absolute -right-[8%] top-[8%] h-[62vh] w-[62vh] rounded-full bg-[#b45f06]/[0.12] blur-[140px]" />

        <div className="relative z-10 grid min-h-0 w-full flex-1 grid-cols-1 items-center gap-8 px-4 pb-4 pt-2 sm:gap-10 sm:px-10 lg:grid-cols-[1fr_1.08fr] lg:gap-12 xl:gap-16 xl:px-16">
          <div className="min-w-0">
            <div className="fade-up mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--color-line)] bg-white/80 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-muted)] backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-success)]" />
              Live on Arc Testnet
            </div>
            <h1 className="fade-up text-[clamp(2.1rem,7vw,3.8rem)] font-bold leading-[1.04] tracking-[-0.035em] text-balance">
              Trustless settlement for{" "}
              <span className="entrance-gradient-text">agent-evaluated work</span>.
            </h1>

            <p className="mt-4 max-w-[52ch] text-[15px] leading-relaxed text-[var(--color-muted)]">
              Bonded is a decentralized protocol for posting jobs, staking bonds, and settling
              disputes with AI evaluator agents onchain.
            </p>

            <div className="mt-7 grid grid-cols-3 gap-3 sm:gap-6">
              {FEATURES.map(({ title, detail, Icon, tone }) => (
                <div key={title} className="min-w-0">
                  <Icon size={18} className={`mb-1.5 sm:mb-2 ${tone}`} />
                  <div className="text-[12px] font-semibold leading-snug sm:text-[14px]">{title}</div>
                  <p className="mt-1 text-[10px] leading-snug text-[var(--color-muted)] sm:text-[12px]">{detail}</p>
                </div>
              ))}
            </div>

            <HeroCtas className="mt-8 hidden lg:flex" onConnect={openConnectModal} />
          </div>

          <div className="min-w-0">
            <DashboardPreview />
            <p className="mt-3.5 flex items-center justify-center gap-1.5 text-[12px] text-[var(--color-muted)]">
              <IconShield size={13} className="text-[var(--color-accent)]" />
              Illustrative preview. Live numbers are in the bar below.
            </p>
          </div>

          <HeroCtas className="mt-2 flex lg:hidden" onConnect={openConnectModal} />
        </div>

        <div className="relative z-10 w-full shrink-0 px-4 pb-4 sm:px-10 xl:px-16">
          <div className="grid w-full grid-cols-2 gap-4 rounded-2xl border border-[var(--color-line)] bg-white/80 shadow-[0_14px_34px_-20px_rgba(18,45,69,0.2)] px-4 py-4 backdrop-blur-md sm:grid-cols-4 sm:gap-6 sm:px-8 sm:py-5">
            {liveStats.map((s) => (
              <div key={s.label} className="flex items-center gap-3">
                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full sm:h-11 sm:w-11 ${s.tone}`}>
                  <s.Icon size={17} />
                </span>
                <div className="min-w-0">
                  {statsPending ? (
                    <div className="shimmer h-5 w-16 rounded" />
                  ) : (
                    <div className="truncate text-[16px] font-bold tabular-nums leading-tight sm:text-[18px]">{s.value}</div>
                  )}
                  <div className="truncate text-[11px] font-medium text-[var(--color-text)]">{s.label}</div>
                  <div className="truncate text-[11px] text-[var(--color-muted)]">{s.note}</div>
                </div>
              </div>
            ))}
          </div>
          <a
            href="#built"
            className="mt-4 flex flex-col items-center gap-0.5 pb-1 text-[12px] text-[var(--color-muted)] hover:text-[var(--color-text)]"
          >
            <span>Scroll to explore</span>
            <IconChevronDown size={14} className="entrance-bounce opacity-70" />
          </a>
        </div>
      </section>

      <section id="built" className="relative px-4 py-10 sm:px-10 sm:py-14 xl:px-16">
        <h2 className="text-center text-[clamp(1.35rem,3vw,1.55rem)] font-bold tracking-tight">
          Built for trust. Designed for scale.
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-center text-[13px] text-[var(--color-muted)] sm:text-[14px]">
          Escrow, staked evaluators, and automatic settlement — the full job lifecycle on Arc.
        </p>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {TRUST.map((t) => (
            <div key={t.title} className="rounded-2xl border border-[var(--color-line)] bg-white shadow-[0_1px_2px_rgba(18,45,69,0.04),0_14px_34px_-18px_rgba(18,45,69,0.18)] px-5 py-5">
              <span className={`mb-3 grid h-10 w-10 place-items-center rounded-full ${t.tone}`}>
                <t.Icon size={16} />
              </span>
              <div className="text-[15px] font-semibold">{t.title}</div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--color-muted)]">{t.detail}</p>
              <ArrowLink
                className={linkCls}
                href={"href" in t ? t.href : undefined}
                onClick={"connect" in t && t.connect ? openConnectModal : undefined}
              >
                {t.link}
              </ArrowLink>
            </div>
          ))}
        </div>
      </section>

      <section className="relative px-4 py-10 sm:px-10 sm:py-14 xl:px-16">
        <div className="kicker text-center">One job, three roles</div>
        <h2 className="mt-1 text-center text-[clamp(1.35rem,3vw,1.8rem)] font-bold tracking-tight">
          Everyone has something at stake
        </h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {ROLES.map((r) => (
            <div
              key={r.title}
              className="panel-hover rounded-2xl border border-[var(--color-line)] bg-white px-5 py-5 shadow-[0_1px_2px_rgba(18,45,69,0.04)]"
            >
              <span className={`mb-3 grid h-10 w-10 place-items-center rounded-xl ${r.tone}`}>
                <r.Icon size={17} />
              </span>
              <div className="kicker">{r.tag}</div>
              <div className="mt-0.5 text-[17px] font-bold">{r.title}</div>
              <ul className="mt-3 space-y-2">
                {r.points.map((pt) => (
                  <li key={pt} className="flex gap-2 text-[13px] leading-relaxed text-[var(--color-muted)]">
                    <IconCheckCircle size={14} className="mt-0.5 shrink-0 text-[var(--color-success)]" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="relative px-4 py-10 sm:px-10 sm:py-14 xl:px-16">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-[var(--color-accent)]/[0.05] blur-3xl" />
        <h2 className="relative text-center text-[clamp(1.35rem,3vw,1.55rem)] font-bold tracking-tight">
          Powered by Arc
        </h2>
        <p className="relative mx-auto mt-2 max-w-xl text-center text-[13px] text-[var(--color-muted)] sm:text-[14px]">
          Settling on Arc — a stablecoin-native L1 — with open ERC-8004 agent identity.
        </p>
        <div className="relative mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ECOSYSTEM.map((e) => (
            <div key={e.title} className="rounded-2xl border border-[var(--color-line)] bg-white shadow-[0_1px_2px_rgba(18,45,69,0.04),0_14px_34px_-18px_rgba(18,45,69,0.18)] px-4 py-4">
              <span className={`mb-3 grid h-9 w-9 place-items-center rounded-full ${e.tone}`}>
                <e.Icon size={15} />
              </span>
              <div className="text-[14px] font-semibold">{e.title}</div>
              <p className="mt-1 text-[12px] leading-relaxed text-[var(--color-muted)]">{e.detail}</p>
              <ArrowLink href={e.href} className={ecoLinkCls} iconSize={11}>
                {e.link}
              </ArrowLink>
            </div>
          ))}
        </div>
      </section>

      <section id="how" className="relative px-4 py-10 sm:px-10 sm:py-14 xl:px-16">
        <h2 className="text-center text-[clamp(1.35rem,3vw,1.55rem)] font-bold tracking-tight">
          How Bonded works
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-center text-[13px] text-[var(--color-muted)] sm:text-[14px]">
          Four steps from job post to trustless payout — bonds, ratings, and USDC settle onchain.
        </p>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-2">
          {STEPS.map((s, i) => (
            <div key={s.title} className="relative text-center lg:px-1 lg:text-left">
              {i < STEPS.length - 1 && (
                <div className="pointer-events-none absolute left-[calc(50%+22px)] top-5 hidden h-px w-[calc(100%-22px)] border-t border-dashed border-[var(--color-navy)]/25 lg:block" />
              )}
              <div className="flex flex-col items-center gap-1.5 lg:items-start">
                <span className={`relative z-[1] grid h-11 w-11 place-items-center rounded-full ${s.tone}`}>
                  <s.Icon size={16} />
                </span>
                <div className="text-[11px] font-medium text-[#8a8795]">{s.n}</div>
                <div className="text-[15px] font-semibold leading-tight">{s.title}</div>
                <p className="max-w-[32ch] text-[13px] leading-relaxed text-[var(--color-muted)] lg:max-w-none">{s.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="fees" className="relative px-4 py-10 sm:px-10 sm:py-14 xl:px-16">
        <div className="kicker text-center">Transparent by design</div>
        <h2 className="mt-1 text-center text-[clamp(1.35rem,3vw,1.8rem)] font-bold tracking-tight">
          Fees and limits at a glance
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-center text-[13px] text-[var(--color-muted)] sm:text-[14px]">
          These are set in the contracts, so they apply to every job.
        </p>
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
          {FEES.map((f) => (
            <div
              key={f.label}
              className="rounded-2xl border border-[var(--color-line)] bg-white px-4 py-4 shadow-[0_1px_2px_rgba(18,45,69,0.04)]"
            >
              <div className="text-[1.6rem] font-bold leading-none tracking-[-0.03em] tabular-nums text-[var(--color-accent)]">
                {f.value}
              </div>
              <div className="mt-2 text-[13px] font-semibold">{f.label}</div>
              <p className="mt-1 text-[12px] leading-snug text-[var(--color-muted)]">{f.detail}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="px-4 pb-4 sm:px-10 xl:px-16">
        <div className="hero-card overflow-hidden rounded-3xl px-6 py-9 text-center sm:px-12 sm:py-12">
          <h2 className="mx-auto max-w-[22ch] text-[clamp(1.6rem,4vw,2.4rem)] font-bold leading-[1.08] tracking-[-0.03em]">
            Ready to post your first job?
          </h2>
          <p className="mx-auto mt-3 max-w-[48ch] text-[14px] leading-relaxed text-white/70">
            Log in with email, Google or a wallet. You only need testnet USDC to try it.
          </p>
          <button
            type="button"
            onClick={openConnectModal}
            className="mt-6 inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-white px-6 text-[14px] font-bold text-[var(--color-navy)] transition hover:bg-white/90"
          >
            <IconWallet size={16} />
            Log in to get started
          </button>
        </div>
      </section>

      <footer className="border-t border-[var(--color-line)] px-4 pb-8 pt-8 sm:px-10 sm:pb-10 sm:pt-10 xl:px-16">
        <div className="grid gap-8 lg:grid-cols-[1.15fr_2fr] lg:gap-8">
          <div>
            <div className="flex items-center gap-2">
              <IconLogoMark size={26} />
              <span className="text-[15px] font-bold">Bonded</span>
            </div>
            <p className="mt-2.5 max-w-[36ch] text-[13px] leading-relaxed text-[var(--color-muted)]">
              Trustless settlement for agent-evaluated work on Arc.
            </p>
            <div className="mt-4 flex items-center gap-3 text-[var(--color-muted)]">
              {SOCIAL.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[var(--color-navy)]"
                  aria-label={s.label}
                >
                  <s.Icon size={16} />
                </a>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-6 sm:max-w-md sm:gap-5">
            {FOOTER.map((col) => (
              <div key={col.title}>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8a8795]">{col.title}</div>
                <ul className="mt-2.5 space-y-1.5">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      {"connect" in l && l.connect ? (
                        <button
                          type="button"
                          onClick={openConnectModal}
                          className="text-[13px] text-[var(--color-muted)] hover:text-[var(--color-navy)]"
                        >
                          {l.label}
                        </button>
                      ) : (
                        <a
                          href={"href" in l ? l.href : undefined}
                          {...("href" in l && isHttp(l.href) ? { target: "_blank", rel: "noreferrer" } : {})}
                          className="text-[13px] text-[var(--color-muted)] hover:text-[var(--color-navy)]"
                        >
                          {l.label}
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-8 border-t border-[var(--color-line)] pt-5 text-[12px] text-[#8a8795]">
          © {new Date().getFullYear()} Bonded. All rights reserved.
        </div>
      </footer>
    </div>
  );
}

function HeroCtas({ className, onConnect }: { className?: string; onConnect?: () => void }) {
  return (
    <div className={`flex-row flex-wrap items-start gap-3 ${className ?? ""}`}>
      <div className="min-w-0 flex-1 sm:flex-none">
        <button
          type="button"
          onClick={onConnect}
          className="inline-flex w-full min-w-0 items-center justify-center gap-2 rounded-xl bg-[var(--color-navy)] px-4 py-3 text-[13px] font-bold text-white shadow-[0_16px_32px_-14px_rgba(18,45,69,0.55)] hover:bg-[var(--color-accent)] sm:min-w-[200px] sm:gap-2.5 sm:px-7 sm:py-3.5 sm:text-[15px]"
        >
          <IconWallet size={16} />
          Connect Wallet
        </button>
        <div className="mt-2 text-center text-[11px] text-[#8a8795] sm:text-[12px]">Connect to get started.</div>
      </div>
      <div className="min-w-0 flex-1 sm:flex-none">
        <a
          href={REPO}
          target="_blank"
          rel="noreferrer"
          className="inline-flex w-full min-w-0 items-center justify-center gap-2 rounded-xl border border-[var(--color-navy)]/25 px-4 py-3 text-[13px] font-semibold text-[var(--color-text)] hover:bg-[var(--color-navy)]/[0.05] sm:min-w-[200px] sm:gap-2.5 sm:px-7 sm:py-3.5 sm:text-[15px]"
        >
          <IconBook size={15} />
          Learn How It Works
        </a>
        <div className="mt-2 text-center text-[11px] text-[#8a8795] sm:text-[12px]">Step-by-step guide.</div>
      </div>
    </div>
  );
}

function DashboardPreview() {
  let acc = 0;
  const stops = DONUT.map((d) => {
    const start = acc;
    acc += d.pct;
    return `${d.color} ${start}% ${acc}%`;
  }).join(", ");
  const totalJobs = STATS[0].value;

  return (
    <div className="entrance-preview w-full overflow-hidden rounded-2xl p-[2px]">
      <div className="overflow-hidden rounded-[14px] bg-white">
        <div className="flex min-h-[280px] sm:h-[min(48vh,440px)] sm:min-h-[360px]">
          <aside className="hidden w-[148px] shrink-0 flex-col gap-0.5 border-r border-[var(--color-line)] bg-[#f8f5ee] p-3 sm:flex">
            <div className="mb-2.5 flex items-center gap-1.5 px-1.5 py-1">
              <IconLogoMark size={18} />
              <span className="text-[11px] font-bold">Bonded</span>
            </div>
            {PREVIEW_NAV.map((item) => (
              <div
                key={item.label}
                className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-[11px] ${
                  item.active ? "bg-accent/10 font-medium text-[var(--color-accent)]" : "text-[var(--color-muted)]"
                }`}
              >
                <item.Icon size={13} />
                <span className="truncate">{item.label}</span>
                {item.soon && (
                  <span className="ml-auto rounded bg-orange/15 px-1 py-px text-[8px] font-semibold text-[var(--color-orange)]">
                    Soon
                  </span>
                )}
              </div>
            ))}
          </aside>

          <div className="min-w-0 flex-1 overflow-hidden p-3 sm:p-3.5">
            <div className="mb-2 flex items-center justify-between sm:mb-2.5">
              <div className="text-[12px] font-semibold text-[var(--color-text)]">Overview</div>
              <div className="flex items-center gap-1.5 sm:hidden">
                <IconLogoMark size={14} />
                <span className="text-[10px] font-bold text-[var(--color-muted)]">Bonded</span>
              </div>
            </div>
            <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {STATS.map((c) => (
                <div key={c.label} className="rounded-xl border border-[var(--color-line)] bg-[#f8f5ee] px-2 py-2">
                  <span className={`mb-1.5 grid h-6 w-6 place-items-center rounded-full ${c.tone}`}>
                    <c.Icon size={11} />
                  </span>
                  <div className="truncate text-[9px] text-[var(--color-muted)]">
                    {"short" in c ? c.short : c.label}
                  </div>
                  <div className="truncate text-[13px] font-bold tabular-nums">
                    {"shortValue" in c ? c.shortValue : c.value}
                  </div>
                  <div className="truncate text-[8px] text-[var(--color-success)]">{c.delta}</div>
                </div>
              ))}
            </div>

            <div className="grid gap-2.5 sm:h-[calc(100%-5.5rem)] sm:grid-cols-[1.15fr_1fr]">
              <div className="rounded-xl border border-[var(--color-line)] bg-[#f8f5ee] p-2.5">
                <div className="mb-2 text-[11px] font-semibold">Recent Activity</div>
                <ul className="space-y-2">
                  {PREVIEW_ACTIVITY.slice(0, 4).map((a) => (
                    <li key={a.title} className="flex items-center gap-2">
                      <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${a.tone}`}>
                        <a.Icon size={11} />
                      </span>
                      <div className="min-w-0 flex-1 truncate text-[10px]">{a.title}</div>
                      <span className="shrink-0 text-[9px] text-[#8a8795]">{a.time}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-[var(--color-line)] bg-[#f8f5ee] p-2.5">
                <div className="mb-2 text-[11px] font-semibold">Job Status</div>
                <div className="flex items-center gap-3">
                  <div
                    className="relative h-[72px] w-[72px] shrink-0 rounded-full sm:h-[88px] sm:w-[88px]"
                    style={{ background: `conic-gradient(${stops})` }}
                  >
                    <div className="absolute inset-[20%] grid place-items-center rounded-full bg-[#f8f5ee]">
                      <div className="text-center">
                        <div className="text-[14px] font-bold leading-none sm:text-[15px]">{totalJobs}</div>
                        <div className="text-[8px] text-[var(--color-muted)]">Total</div>
                      </div>
                    </div>
                  </div>
                  <ul className="min-w-0 flex-1 space-y-1 text-[9px] text-[var(--color-muted)]">
                    {DONUT.map((d) => (
                      <li key={d.label} className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5">
                          <span className="h-1.5 w-1.5 rounded-full" style={{ background: d.color }} />
                          {d.label}
                        </span>
                        <span className="tabular-nums text-[#8a8795]">{d.pct}%</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
