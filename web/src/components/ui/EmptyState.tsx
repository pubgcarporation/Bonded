import type { ComponentType, ReactNode } from "react";

export function EmptyState({
  Icon,
  title,
  hint,
  action,
}: {
  Icon: ComponentType<{ size?: number; className?: string }>;
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div className="panel fade-up flex flex-col items-center rounded-xl px-4 py-8 text-center md:rounded-2xl md:py-12">
      <span className="icon-chip mb-3 h-11 w-11 bg-accent/10 text-[var(--color-accent)]">
        <Icon size={18} />
      </span>
      <h3 className="text-sm font-bold md:text-base">{title}</h3>
      {hint && <p className="mt-1 max-w-[42ch] text-xs leading-relaxed text-[var(--color-muted)] md:text-sm">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
