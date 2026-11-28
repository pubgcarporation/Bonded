import type { ComponentType } from "react";
import { Link, NavLink } from "react-router-dom";
import { ConnectButton } from "@/components/wallet/ConnectButton";
import {
  IconBook,
  IconBriefcase,
  IconClock,
  IconLayout,
  IconList,
  IconLogoMark,
  IconStar,
  IconUsers,
} from "@/components/ui/Icons";
import { useScrollHide } from "@/hooks/useScrollHide";

const links: {
  to: string;
  label: string;
  end?: boolean;
  Icon: ComponentType<{ size?: number; className?: string }>;
}[] = [
  { to: "/", label: "Dashboard", end: true, Icon: IconLayout },
  { to: "/jobs", label: "Jobs", Icon: IconBriefcase },
  { to: "/agents", label: "Agents", Icon: IconUsers },
  { to: "/my-jobs", label: "My Jobs", Icon: IconList },
  { to: "/rewards", label: "Rewards", Icon: IconStar },
  { to: "/my-activity", label: "Activity", Icon: IconClock },
  { to: "/faq", label: "FAQ", Icon: IconBook },
];

/** Top navigation bar, same style as the landing page header. */
export function TopNav() {
  const hidden = useScrollHide();
  return (
    <header
      className={`sticky top-0 z-40 flex w-full items-center justify-between gap-3 border-b border-[var(--color-line)] bg-[#07060f]/70 px-4 py-3 backdrop-blur-md transition-transform duration-200 ease-out sm:px-8 xl:px-16 ${
        hidden ? "-translate-y-full pointer-events-none" : "translate-y-0"
      }`}
    >
      <Link to="/" className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-2.5" aria-label="Bonded home">
        <IconLogoMark size={30} />
        <span className="truncate font-[family-name:var(--font-display)] text-[18px] font-bold italic tracking-tight">
          Bonded
        </span>
      </Link>

      <nav className="no-scrollbar hidden min-w-0 items-center gap-1 overflow-x-auto md:flex" aria-label="Primary">
        {links.map(({ to, label, end, Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-[13px] font-medium transition ${
                isActive
                  ? "bg-[linear-gradient(180deg,rgba(124,58,237,0.5),rgba(91,33,182,0.4))] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]"
                  : "text-[var(--color-muted)] hover:bg-white/[0.06] hover:text-[var(--color-text)]"
              }`
            }
          >
            <Icon size={15} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="shrink-0">
        <ConnectButton />
      </div>
    </header>
  );
}
