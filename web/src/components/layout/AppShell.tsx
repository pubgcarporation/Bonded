import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { ToastHost } from "@/components/ui/Toast";
import { useIndexedState, useResetIndexed } from "@/hooks/useIndexedState";
import { MobileNav } from "./MobileNav";
import { PullToRefresh } from "./PullToRefresh";
import { ServiceProvider } from "./ServiceUnreachable";
import { TopNav } from "./TopNav";
import { CreateJobFab } from "./CreateJobFab";

const TITLES: [RegExp, string][] = [
  [/^\/$/, "Dashboard"],
  [/^\/jobs\/new/, "Create job"],
  [/^\/jobs\/\d+/, "Job"],
  [/^\/jobs/, "Jobs"],
  [/^\/agents\/\d+/, "Agent"],
  [/^\/agents/, "Agents"],
  [/^\/my-jobs/, "My jobs"],
  [/^\/my-activity/, "My activity"],
  [/^\/rewards/, "Rewards"],
  [/^\/faq/, "FAQ"],
];

export function AppShell() {
  const { pathname } = useLocation();
  useEffect(() => {
    const hit = TITLES.find(([re]) => re.test(pathname));
    document.title = hit ? `${hit[1]} | Bonded` : "Bonded";
  }, [pathname]);
  const { isError, isFetched, isFetching, data } = useIndexedState();
  const resetIndexed = useResetIndexed();
  const down = isFetched && isError && !data && !isFetching;

  return (
    <div className="flex min-h-screen flex-col">
      <TopNav />
      <main className="shell-main mx-auto w-full min-w-0 max-w-[1320px] flex-1 overflow-x-clip px-3 py-4 pb-[104px] md:px-6 md:py-6 md:pb-10 xl:px-10">
        <ServiceProvider down={down} retry={() => void resetIndexed()}>
          <Outlet />
        </ServiceProvider>
      </main>
      <PullToRefresh />
      <MobileNav />
      <CreateJobFab />
      <ToastHost />
    </div>
  );
}
