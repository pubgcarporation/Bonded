import type { ComponentType } from "react";
import { NavLink } from "react-router-dom";
import {
  IconBriefcase,
  IconClock,
  IconLayout,
  IconList,
  IconUsers,
} from "@/components/ui/Icons";

const items: {
  to: string;
  label: string;
  end?: boolean;
  Icon: ComponentType<{ size?: number; className?: string }>;
}[] = [
  { to: "/", label: "Home", end: true, Icon: IconLayout },
  { to: "/jobs", label: "Jobs", Icon: IconBriefcase },
  { to: "/agents", label: "Agents", Icon: IconUsers },
  { to: "/my-jobs", label: "My Jobs", Icon: IconList },
  { to: "/my-activity", label: "Activity", Icon: IconClock },
];

export function MobileNav() {
  return (
    <nav
      className="mobile-nav fixed inset-x-3 z-50 rounded-[1.75rem] border border-[var(--color-line)] bg-[var(--color-panel)]/85 backdrop-blur-xl md:hidden"
      style={{ bottom: "max(10px, env(safe-area-inset-bottom, 0px))" }}
    >
      <div className="flex items-stretch gap-1 p-1.5">
        {items.map(({ to, label, end, Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex min-h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-0.5 py-1.5 text-[10px] font-semibold leading-none transition ${
                isActive
                  ? "bg-[linear-gradient(180deg,rgba(124,58,237,0.55),rgba(91,33,182,0.45))] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]"
                  : "text-[var(--color-muted)]"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={18} className={isActive ? "text-white" : "opacity-75"} />
                <span className="truncate">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
