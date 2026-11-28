import type { Address } from "viem";
import {
  bondedAbi,
  evaluatorStakeAbi,
  providerBondAbi,
  erc20Abi,
  identityRegistryAbi,
} from "@/abi";

// Defaults are the Arc Testnet deployment, so the app still loads if a host
// (e.g. Vercel) has no VITE_* variables set. Env vars override them.
const DEFAULTS = {
  VITE_BONDED_ADDRESS: "0x28060e8Bf2b28Ce690d240a30B6B2d01a2D46DA0",
  VITE_EVALUATOR_STAKE_ADDRESS: "0x47CB03Ea53342785C584969732630dB7fd19f81a",
  VITE_PROVIDER_BOND_ADDRESS: "0x9DA38d3f80B2fa714A9772bF8aEbA30Ea5908FC6",
} as const;

function addr(key: keyof typeof DEFAULTS): Address {
  const v = (import.meta.env[key] as string | undefined) || DEFAULTS[key];
  return v as Address;
}

export const USDC_DECIMALS = 6;
export const BOND_BP = 2000;
export const EVALUATOR_FEE_BP = 500;
export const CANCEL_FEE_BP = 100;
export const RESOLVE_WINDOW_SEC = 7 * 86400;

export const addresses = {
  usdc: (import.meta.env.VITE_USDC_ADDRESS ||
    "0x3600000000000000000000000000000000000000") as Address,
  identity: (import.meta.env.VITE_IDENTITY_ADDRESS ||
    "0x8004A818BFB912233c491871b3d84c89A494BD9e") as Address,
  bonded: addr("VITE_BONDED_ADDRESS"),
  evaluatorStake: addr("VITE_EVALUATOR_STAKE_ADDRESS"),
  providerBond: addr("VITE_PROVIDER_BOND_ADDRESS"),
};

export const contracts = {
  bonded: { address: addresses.bonded, abi: bondedAbi },
  evaluatorStake: { address: addresses.evaluatorStake, abi: evaluatorStakeAbi },
  providerBond: { address: addresses.providerBond, abi: providerBondAbi },
  usdc: { address: addresses.usdc, abi: erc20Abi },
  identity: { address: addresses.identity, abi: identityRegistryAbi },
} as const;
