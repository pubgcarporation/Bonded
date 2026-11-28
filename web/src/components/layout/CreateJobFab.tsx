import { Link, useLocation } from "react-router-dom";
import { IconPlus } from "@/components/ui/Icons";

/** Floating "+" button (bottom right) that starts a new job from any page. */
export function CreateJobFab() {
  const { pathname } = useLocation();
  if (pathname === "/jobs/new") return null;
  return (
    <Link
      to="/jobs/new"
      aria-label="Create a job"
      title="Create a job"
      className="accent-btn group fixed bottom-[96px] right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full shadow-[0_14px_34px_-8px_rgba(124,58,237,0.75)] transition hover:scale-105 active:scale-95 md:bottom-8 md:right-8 md:h-16 md:w-16"
    >
      <IconPlus size={26} />
      <span className="pointer-events-none absolute right-full mr-3 hidden whitespace-nowrap rounded-lg border border-[var(--color-line)] bg-[var(--color-panel)] px-2.5 py-1 text-xs font-medium text-[var(--color-text)] opacity-0 shadow-lg transition group-hover:opacity-100 md:block">
        Create job
      </span>
    </Link>
  );
}
