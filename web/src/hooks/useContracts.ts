import { useMemo } from "react";
import { useReadContracts, useWriteContract } from "wagmi";
import { parseUnits } from "viem";
import { USDC_DECIMALS, contracts } from "@/config/contracts";
import { emptyAgent } from "@/libs/arcscan";
import { useIndexedState, useInvalidateIndexed } from "@/hooks/useIndexedState";

export function parseUsdcInput(value: string) {
  return parseUnits(value || "0", USDC_DECIMALS);
}

export function useWriteSettle() {
  return useWriteContract();
}

export function useAgent(agentId?: bigint) {
  const { data, isLoading } = useIndexedState();
  const invalidate = useInvalidateIndexed();
  const enabled = agentId !== undefined && agentId > 0n;

  // The contract is the source of truth for stake, limits and online/offline state,
  // so read it directly instead of waiting for the explorer index to catch up.
  const chain = useReadContracts({
    allowFailure: true,
    contracts: enabled
      ? [
          { ...contracts.evaluatorStake, functionName: "agents", args: [agentId!] },
          { ...contracts.evaluatorStake, functionName: "isActive", args: [agentId!] },
        ]
      : [],
    query: { enabled, staleTime: 4_000, refetchInterval: 8_000 },
  });

  const agent = useMemo(() => {
    if (!enabled || !data) return undefined;
    const row = data.agents.find((a) => a.id === agentId) ?? emptyAgent(agentId!);
    const t = chain.data?.[0]?.result as
      | readonly [bigint, bigint, bigint, number, bigint | number, bigint, bigint, boolean, boolean, boolean]
      | undefined;
    const act = chain.data?.[1]?.result as boolean | undefined;
    if (!t) return { ...row, score: row.scoreTenths };
    const stake = t[0];
    return {
      ...row,
      stake,
      maxExpiry: BigInt(t[4]),
      maxBudget: t[5],
      offline: t[7],
      pendingSlash: t[8],
      retired: t[9],
      active: act ?? row.active,
      available: stake > row.locked ? stake - row.locked : 0n,
      score: row.scoreTenths,
    };
  }, [data, agentId, enabled, chain.data]);

  return {
    agent,
    isLoading: isLoading && !data,
    refetch: async () => {
      await Promise.all([invalidate(), chain.refetch()]);
    },
  };
}
