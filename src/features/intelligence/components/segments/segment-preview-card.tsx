"use client";

import {
  Copy01Icon,
  Megaphone01Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { useState } from "react";

import { hugeicon } from "@/components/common";

import { formatCount } from "@/utils/number-format";

import { SegmentRuleExplanation } from "./segment-rule-explanation";
import type { IntelligenceSegmentPreview } from "@/intelligence/segment-rules.service";
import { truncateMiddle } from "@/intelligence/utils/segment-builder";

const CheckIcon = hugeicon(Tick02Icon, "CheckIcon");
const ClipboardDocumentIcon = hugeicon(Copy01Icon, "ClipboardDocumentIcon");
const MegaphoneIcon = hugeicon(Megaphone01Icon, "MegaphoneIcon");

export interface SegmentPreviewCardProps {
  preview: IntelligenceSegmentPreview | null;
  isFetching: boolean;
  isError: boolean;
  /** Why the draft cannot be previewed yet (an incomplete rule), or null. */
  draftProblem: string | null;
  onCreateCampaign: () => void;
  creatingCampaign: boolean;
}

/**
 * Live preview of the draft segment: members, reachable per channel, the
 * per-rule breakdown and sample wallets. Counted by the same evaluator a
 * send uses, so this is the number the campaign reaches.
 */
export function SegmentPreviewCard({
  preview,
  isFetching,
  isError,
  draftProblem,
  onCreateCampaign,
  creatingCampaign,
}: SegmentPreviewCardProps) {
  const previewCount = draftProblem ? null : (preview?.matchCount ?? null);
  const sampleWallets =
    previewCount !== null ? (preview?.sampleWallets ?? []) : [];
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
          : isFetching && !draftProblem
            ? "…"
            : "-"}
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        {draftProblem
          ? `${draftProblem} to preview.`
          : previewCount !== null
            ? "matching contacts · updates as you edit"
            : isError
              ? "Couldn't preview these rules. Saving shows any problem."
              : "Counting…"}
      </p>
      {previewCount !== null && preview?.reachable ? (
        <p className="mt-1 text-xs text-muted-foreground">
          Reachable: {formatCount(preview.reachable.email)} by email ·{" "}
          {formatCount(preview.reachable.push)} by push
        </p>
      ) : null}
      {previewCount !== null && preview?.explanation ? (
        <div className="mt-4">
          <SegmentRuleExplanation explanation={preview.explanation} />
        </div>
      ) : null}

      {previewCount !== null && sampleWallets.length > 0 ? (
        <ul className="mt-4 space-y-2">
          {sampleWallets.map((w) => (
            <li key={w.address} className="flex items-center gap-2 text-sm">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold uppercase text-link">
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
                    className="h-3.5 w-3.5 text-success"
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
        className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-link hover:text-link/80 disabled:opacity-50"
      >
        <MegaphoneIcon aria-hidden="true" className="h-4 w-4" />
        {creatingCampaign ? "Creating…" : "Create campaign from segment"}
      </button>
    </div>
  );
}
