import { useCallback, useEffect, useRef, useState } from "react";
import { useLogin, useLogout, usePrivy } from "@privy-io/react-auth";
import { useAccount, useReadContract } from "wagmi";
import { contracts } from "@/config/contracts";
import { IconChevronDown, IconUsdc } from "@/components/ui/Icons";
import { formatUsdc, shortAddr } from "@/utils/format";

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition hover:brightness-110 disabled:opacity-60";

const EXPLORER = "https://explorer.testnet.arc.io";
const FAUCET = import.meta.env.VITE_FAUCET_URL || "https://faucet.circle.com";

/** Opens the Privy login modal (email, social, or external wallet). */
export function useConnectModal() {
  const { ready, authenticated } = usePrivy();
  const { login } = useLogin();
  return {
    openConnectModal: ready && !authenticated ? () => login() : undefined,
  };
}

function CopyIcon({ done }: { done: boolean }) {
  return done ? (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M20 6 9 17l-5-5" />
    </svg>
  ) : (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

function AccountMenu({ placement }: { placement: "down" | "up" }) {
  const { logout } = useLogout();
  const { address } = useAccount();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const balance = useReadContract({
    ...contracts.usdc,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: !!address && open, refetchInterval: open ? 10_000 : false },
  });

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const onCopy = useCallback(async () => {
    if (!address) return;
    if (await copyText(address)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }
  }, [address]);

  const bal = balance.data as bigint | undefined;

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={`${BASE} border border-[var(--color-line)] bg-white text-[var(--color-text)] shadow-sm hover:bg-[var(--color-panel-2)]`}
      >
        <span className="h-2 w-2 rounded-full bg-success" />
        <span className="tabular-nums">{address ? shortAddr(address) : "Connected"}</span>
        <IconChevronDown size={13} className={`opacity-60 transition ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          role="menu"
          className={`absolute z-[60] w-[280px] max-w-[calc(100vw-1.5rem)] rounded-2xl border border-[var(--color-line)] bg-white p-3 shadow-[0_18px_44px_-16px_rgba(18,45,69,0.35)] ${
            placement === "up" ? "bottom-full left-0 mb-2" : "right-0 top-full mt-2"
          }`}
        >
          <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--color-muted)]">
            Balance
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-2xl font-bold tabular-nums tracking-tight">
            {address ? (
              balance.isLoading ? (
                <span className="h-7 w-24 animate-pulse rounded bg-navy/10" />
              ) : balance.isError ? (
                <span className="text-sm font-medium text-[var(--color-danger)]">Could not load</span>
              ) : (
                <>
                  {formatUsdc(bal ?? 0n)}
                  <IconUsdc size={18} />
                </>
              )
            ) : (
              "—"
            )}
          </div>
          <div className="mt-0.5 text-[11px] text-[var(--color-muted)]">USDC on Arc Testnet (also pays gas)</div>

          <div className="mt-3 rounded-xl border border-[var(--color-line)] bg-[var(--color-panel-2)] p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--color-muted)]">
              Wallet address
            </div>
            <div className="mt-1 flex items-start gap-2">
              <code className="min-w-0 flex-1 break-all font-mono text-[11px] leading-snug">{address}</code>
              <button
                type="button"
                onClick={() => void onCopy()}
                aria-label="Copy wallet address"
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-[var(--color-line)] bg-white px-2 text-[11px] font-semibold hover:bg-navy/5"
              >
                <CopyIcon done={copied} />
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>

          <div className="mt-2 grid grid-cols-2 gap-2">
            <a
              href={address ? `${EXPLORER}/address/${address}` : EXPLORER}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center justify-center rounded-lg border border-[var(--color-line)] text-xs font-semibold hover:bg-navy/5"
            >
              View on explorer
            </a>
            <a
              href={FAUCET}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center justify-center rounded-lg border border-[var(--color-line)] text-xs font-semibold hover:bg-navy/5"
            >
              Get test USDC
            </a>
          </div>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              void logout();
            }}
            className="mt-2 inline-flex h-9 w-full items-center justify-center rounded-lg text-xs font-semibold text-[var(--color-danger)] hover:bg-[var(--color-danger)]/10"
          >
            Log out
          </button>
        </div>
      )}
    </div>
  );
}

export function ConnectButton({
  label = "Log in",
  placement = "down",
}: {
  label?: string;
  placement?: "down" | "up";
}) {
  const { ready, authenticated } = usePrivy();
  const { login } = useLogin();

  if (!ready) {
    return (
      <button type="button" disabled className={`${BASE} bg-[var(--color-navy)] text-white`}>
        Loading…
      </button>
    );
  }

  if (!authenticated) {
    return (
      <button
        type="button"
        onClick={() => login()}
        className={`${BASE} bg-[var(--color-navy)] text-white`}
      >
        {label}
      </button>
    );
  }

  return <AccountMenu placement={placement} />;
}
