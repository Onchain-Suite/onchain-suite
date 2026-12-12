"use client";

import { CubeIcon } from "@hugeicons/core-free-icons";
import Link from "next/link";

import { hugeicon } from "@/components/common";

import { cn } from "@/lib/utils";

import {
  CONTRACT_NUDGE_COPY,
  type ContractNudgeContext,
  SETTINGS_CONTRACTS_HREF,
} from "../constants/contract-nudge";
import { useContractNudgeVisible } from "../hooks/use-contract-nudge-visible";

export { SETTINGS_CONTRACTS_HREF };
export type { ContractNudgeContext };

const CubeTransparentIcon = hugeicon(CubeIcon, "CubeTransparentIcon");

export interface ContractAddressNudgeProps {
  context: ContractNudgeContext;
  hasContracts?: boolean;
  className?: string;
}

/**
 * Nudge shown in the enrichment-dependent surfaces (Intelligence agent/SQL and the
 * automation builder) when the org has no saved contract addresses. Enrichment
 * seeds `user_onchain_metrics` from project-settings contracts, so without one
 * agent/SQL return empty and onchain automation triggers have nothing to fire on.
 *
 * Self-fetches by default (its own cache key). When the host already holds the
 * project-settings, pass `hasContracts` to skip the extra request.
 */
export function ContractAddressNudge({
  context,
  hasContracts,
  className,
}: ContractAddressNudgeProps) {
  const visible = useContractNudgeVisible(hasContracts);
  if (!visible) return null;

  const copy = CONTRACT_NUDGE_COPY[context];

  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-xl border border-warning/40 bg-warning-bg p-4",
        className
      )}
    >
      <CubeTransparentIcon
        aria-hidden="true"
        className="mt-0.5 size-5 shrink-0 text-warning"
      />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-foreground">{copy.title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
          {copy.body}
        </p>
      </div>
      <Link
        href={SETTINGS_CONTRACTS_HREF}
        className="shrink-0 rounded-lg bg-warning/20 px-3 py-1.5 text-xs font-semibold text-warning transition-colors hover:bg-warning/30"
      >
        Add contract
      </Link>
    </div>
  );
}

export default ContractAddressNudge;
