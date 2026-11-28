import { Component, StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PrivyProvider } from "@privy-io/react-auth";
import { WagmiProvider } from "@privy-io/wagmi";
import { arcTestnet } from "@/config/chain";
import { wagmiConfig } from "@/config/wagmi";
import App from "@/App";
import "@/styles/index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 3 * 60_000,
      gcTime: 30 * 60_000,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      retry: 0,
    },
  },
});

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="grid min-h-dvh place-items-center bg-[var(--color-ink)] p-6 text-center text-sm text-[var(--color-muted)]">
        <div className="max-w-md space-y-2">
          <p className="font-semibold text-[var(--color-text)]">Bonded failed to load</p>
          <p className="break-words">{this.state.error.message}</p>
        </div>
      </div>
    );
  }
}

const privyAppId = import.meta.env.VITE_PRIVY_APP_ID;

function MissingPrivyId() {
  return (
    <div className="grid min-h-dvh place-items-center bg-[var(--color-ink)] p-6 text-center text-sm text-[var(--color-muted)]">
      <p>
        Set <code className="text-[var(--color-accent)]">VITE_PRIVY_APP_ID</code> in <code>web/.env</code>{" "}
        (get one at dashboard.privy.io), then restart the dev server.
      </p>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
    {privyAppId ? (
      <PrivyProvider
        appId={privyAppId}
        config={{
          loginMethods: ["email", "google", "wallet"],
          defaultChain: arcTestnet,
          supportedChains: [arcTestnet],
          appearance: { theme: "light", accentColor: "#122d45" },
          embeddedWallets: { ethereum: { createOnLogin: "users-without-wallets" } },
        }}
      >
        <QueryClientProvider client={queryClient}>
          <WagmiProvider config={wagmiConfig}>
            <App />
          </WagmiProvider>
        </QueryClientProvider>
      </PrivyProvider>
    ) : (
      <MissingPrivyId />
    )}
    </ErrorBoundary>
  </StrictMode>,
);
