"use client";

import {
  CheckIcon,
  ClipboardDocumentIcon,
  MegaphoneIcon,
} from "@heroicons/react/24/outline";
import { useState } from "react";

import type { IntelligenceSegmentPreviewWallet } from "../../intelligence.service";
import { truncateMiddle } from "../../utils/segment-builder";
import { formatCount } from "@/shared/utils/number-format";

/** Live preview of the draft segment, with sample wallets. */
export function SegmentPreviewCard({
  previewCount,
  isFetching,
  sampleWallets,
  ruleCount,
  match,
  onCreateCampaign,
  creatingCampaign,
}: {
  previewCount: number | null;
  isFetching: boolean;
  sampleWallets: IntelligenceSegmentPreviewWallet[];
  ruleCount: number;
  match: "AND" | "OR";
  onCreateCampaign: () => void;
  creatingCampaign: boolean;
}) {
  const [copiedWallet, setCopiedWallet] = useState<string | null>(null);
  const copyWallet = async (address: string) => {
    try {
      await navigator.clipboard.writeText(address);
      setCopiedWallet(address);
      window.setTimeout(() => setCopiedWallet(null), 1500);
    } catch {
      /* clipboard unavailable - no-op */
    }
  };

  return (
    <div className="rounded-2xl border border-border/60 bg-card/60 p-6">
      <h3 className="text-base font-semibold text-foreground">Live preview</h3>
      <div className="mt-4 text-3xl font-semibold tracking-tight text-foreground">
        {previewCount !== null
          ? formatCount(previewCount)
          : isFetching
            ? "…"
            : "-"}
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        {previewCount !== null ? (
          "matching wallets · updates as you edit"
        ) : (
          <>
            Matching wallets are computed when you save. Refine your rules
            {ruleCount > 0
              ? ` (${ruleCount} rule${ruleCount === 1 ? "" : "s"}, match ${match === "AND" ? "all" : "any"})`
              : ""}
            , then save to resolve the exact set.
          </>
        )}
      </p>

      {previewCount !== null && sampleWallets.length > 0 ? (
        <ul className="mt-4 space-y-2">
          {sampleWallets.map((w) => (
            <li key={w.address} className="flex items-center gap-2 text-sm">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold uppercase text-primary">
                {(w.ens ?? w.address).slice(0, 2)}
              </span>
              {w.ens ? (
                <span className="shrink-0 truncate font-medium text-foreground">
                  {w.ens}
                </span>
              ) : null}
              <span className="truncate font-mono text-xs text-muted-foreground">
                {truncateMiddle(w.address)}
              </span>
              <button
                type="button"
                onClick={() => copyWallet(w.address)}
                aria-label="Copy wallet address"
                className="ml-auto shrink-0 text-muted-foreground transition-colors hover:text-foreground"
              >
                {copiedWallet === w.address ? (
                  <CheckIcon
                    className="h-3.5 w-3.5 text-emerald-500"
                    aria-hidden="true"
                  />
                ) : (
                  <ClipboardDocumentIcon
                    className="h-3.5 w-3.5"
                    aria-hidden="true"
                  />
                )}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <button
        type="button"
        onClick={onCreateCampaign}
        disabled={creatingCampaign}
        className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-primary hover:text-primary/80 disabled:opacity-50"
      >
        <MegaphoneIcon aria-hidden="true" className="h-4 w-4" />
        {creatingCampaign ? "Creating…" : "Create campaign from segment"}
      </button>
    </div>
  );
}
