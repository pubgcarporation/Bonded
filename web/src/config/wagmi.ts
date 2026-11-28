import { createConfig } from "@privy-io/wagmi";
import { http } from "wagmi";
import { arcTestnet } from "./chain";

const rpcUrl = import.meta.env.VITE_RPC_URL || "https://rpc.testnet.arc.io";

export const wagmiConfig = createConfig({
  chains: [arcTestnet],
  pollingInterval: 16_000,
  transports: {
    [arcTestnet.id]: http(rpcUrl, {
      batch: true,
      retryCount: 0,
      timeout: 30_000,
    }),
  },
});
