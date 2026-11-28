import { IconLogoMark } from "@/components/ui/Icons";

export function SplashScreen() {
  return (
    <div className="grid min-h-dvh place-items-center bg-[var(--color-ink)]" role="status" aria-label="Loading Bonded">
      <div className="flex flex-col items-center gap-4">
        <div className="fade-up">
          <IconLogoMark size={64} className="drop-shadow-[0_14px_24px_rgba(124,58,237,0.6)]" />
        </div>
        <div className="shimmer h-1.5 w-28 rounded-full" />
      </div>
    </div>
  );
}
