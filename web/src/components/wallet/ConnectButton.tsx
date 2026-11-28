import { useLogin, useLogout, usePrivy } from "@privy-io/react-auth";
import { useAccount } from "wagmi";
import { shortAddr } from "@/utils/format";

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition hover:brightness-110 disabled:opacity-60";

/** Opens the Privy login modal (email, social, or external wallet). */
export function useConnectModal() {
  const { ready, authenticated } = usePrivy();
  const { login } = useLogin();
  return {
    openConnectModal: ready && !authenticated ? () => login() : undefined,
  };
}

export function ConnectButton({ label = "Log in" }: { label?: string }) {
  const { ready, authenticated } = usePrivy();
  const { login } = useLogin();
  const { logout } = useLogout();
  const { address } = useAccount();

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

  return (
    <button
      type="button"
      onClick={() => void logout()}
      title="Log out"
      className={`${BASE} border border-navy/10 bg-navy/[0.04] text-[var(--color-text)]`}
    >
      <span className="h-2 w-2 rounded-full bg-success" />
      {address ? shortAddr(address) : "Connected"}
    </button>
  );
}
