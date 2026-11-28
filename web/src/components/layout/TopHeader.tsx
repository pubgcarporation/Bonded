import type { ReactNode } from "react";

/** Page title row shown under the top navigation bar. */
export function TopHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-3 flex flex-wrap items-end justify-between gap-3 md:mb-5">
      <div className="min-w-0 flex-1">
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight md:text-3xl">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 line-clamp-2 text-xs leading-snug text-[var(--color-muted)] md:text-sm">
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="flex max-w-full flex-wrap items-center justify-end gap-2">{actions}</div>}
    </div>
  );
}
