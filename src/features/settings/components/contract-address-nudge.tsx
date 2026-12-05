"use client";

import { CubeIcon } from "@hugeicons/core-free-icons";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { hugeicon } from "@/components/common";

import { useAccountOrg } from "@/hooks/client/use-account-org";
import { cn } from "@/lib/utils";

import {
  projectSettingsQueries,
  projectSettingsSelectors,
} from "../project-settings.service";

const CubeTransparentIcon = hugeicon(CubeIcon, "CubeTransparentIcon");

/** Contracts card within the Account tab (scroll-anchored). */
export const SETTINGS_CONTRACTS_HREF =
  "/settings?tab=account&section=contracts";

export type ContractNudgeContext = "intelligence" | "automation";

interface NudgeCopy {
  title: string;
  body: string;
}

const COPY: Record<ContractNudgeContext, NudgeCopy> = {
  intelligence: {
    title: "Add a contract address to enrich your data",
    body: "The AI agent and SQL queries return real onchain metrics once we've indexed your protocol's contracts and enriched the holder wallets.",
  },
  automation: {
    title: "Add a contract address for onchain triggers",
    body: "Onchain triggers fire from wallet activity we enrich off your protocol's contracts. Add at least one so these steps have data to run on.",
  },
};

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
  const provided = typeof hasContracts === "boolean";
  const { organizationId } = useAccountOrg();

  const query = useQuery({
    ...projectSettingsQueries.detail(organizationId),
    enabled: !provided && Boolean(organizationId),
    select: projectSettingsSelectors.hasContracts,
  });

  const resolvedHasContracts = provided ? hasContracts : query.data === true;
  const loading = provided ? false : query.isLoading;

  // Never nag while loading or once at least one contract is saved.
  if (loading || resolvedHasContracts) return null;

  const copy = COPY[context];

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
