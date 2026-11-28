import type { ComponentType } from "react";
import { JobStatus, STATUS_LABEL } from "@/types/job";
import {
  IconBolt,
  IconCheckCircle,
  IconClock,
  IconDoc,
  IconLock,
  IconPlus,
  IconRobotHead,
  IconX,
} from "@/components/ui/Icons";

type IconComp = ComponentType<{ size?: number; className?: string }>;

export const JOB_STATUS_VISUAL: Record<
  JobStatus,
  { Icon: IconComp; tone: string; chip: string; iconColor: string }
> = {
  [JobStatus.Posted]: {
    Icon: IconPlus,
    tone: "bg-blue/20 text-[var(--color-blue)]",
    chip: "bg-blue/15 text-[var(--color-blue)]",
    iconColor: "text-[var(--color-blue)]",
  },
  [JobStatus.AgentPending]: {
    Icon: IconRobotHead,
    tone: "bg-[var(--color-violet)]/20 text-[var(--color-violet)]",
    chip: "bg-[var(--color-violet)]/15 text-[var(--color-violet)]",
    iconColor: "text-[var(--color-violet)]",
  },
  [JobStatus.Open]: {
    Icon: IconBolt,
    tone: "bg-success/15 text-[var(--color-success)]",
    chip: "bg-success/12 text-[var(--color-success)]",
    iconColor: "text-[var(--color-success)]",
  },
  [JobStatus.Claimed]: {
    Icon: IconLock,
    tone: "bg-orange/20 text-[var(--color-orange)]",
    chip: "bg-orange/15 text-[var(--color-orange)]",
    iconColor: "text-[var(--color-orange)]",
  },
  [JobStatus.Submitted]: {
    Icon: IconDoc,
    tone: "bg-cyan/20 text-[var(--color-cyan)]",
    chip: "bg-cyan/15 text-[var(--color-cyan)]",
    iconColor: "text-[var(--color-cyan)]",
  },
  [JobStatus.Completed]: {
    Icon: IconCheckCircle,
    tone: "bg-accent/15 text-[var(--color-accent)]",
    chip: "bg-accent/12 text-[var(--color-accent)]",
    iconColor: "text-[var(--color-accent)]",
  },
  [JobStatus.Rejected]: {
    Icon: IconX,
    tone: "bg-danger/20 text-[var(--color-danger)]",
    chip: "bg-danger/15 text-[var(--color-danger)]",
    iconColor: "text-[var(--color-danger)]",
  },
  [JobStatus.Expired]: {
    Icon: IconClock,
    tone: "bg-navy/12 text-[var(--color-muted)]",
    chip: "bg-navy/8 text-[var(--color-muted)]",
    iconColor: "text-[var(--color-muted)]",
  },
  [JobStatus.Cancelled]: {
    Icon: IconX,
    tone: "bg-danger/15 text-[var(--color-danger)]",
    chip: "bg-danger/12 text-[var(--color-danger)]",
    iconColor: "text-[var(--color-danger)]",
  },
};

export function StatusBadge({ status }: { status: JobStatus }) {
  const { Icon, chip } = JOB_STATUS_VISUAL[status];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide md:px-2 md:text-[10px] ${chip}`}
    >
      <Icon size={10} />
      {STATUS_LABEL[status]}
    </span>
  );
}
