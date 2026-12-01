"use client";

import {
  CheckIcon,
  ChevronDownIcon,
  ChevronUpDownIcon,
  ChevronUpIcon,
  ClipboardDocumentIcon,
  EnvelopeIcon,
  InformationCircleIcon,
} from "@heroicons/react/24/outline";

import { cn } from "@/lib/utils";

import { formatUsd } from "../../utils";
import type { ContactRow } from "../../utils/contact-row";
import { ChainIconCluster } from "../icon-cluster";
import { StageBadge } from "../stage-badge";
import { ChannelDots } from "./channel-dots";

/**
 * The Contacts tab table: one page of contacts. Selection, sort and the
 * copied-wallet flash are owned by the page; this only renders them.
 */
export function ContactsTable({
  rows,
  selectedIds,
  sortDir,
  copiedId,
  onCycleSort,
  onOpen,
  onToggle,
  onCopy,
}: {
  rows: ContactRow[];
  selectedIds: string[];
  sortDir: "asc" | "desc" | null;
  copiedId: string | null;
  onCycleSort: () => void;
  onOpen: (id: string) => void;
  onToggle: (id: string) => void;
  onCopy: (row: ContactRow) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-border text-left text-xs tracking-wide text-muted-foreground uppercase">
            <th className="py-3 pr-4 font-medium">Contact</th>
            <th className="px-4 py-3 font-medium">
              <span
                className="inline-flex cursor-help items-center gap-1"
                title="Lifecycle stage, derived from health, engagement and recent activity. New, Activated, Engaged, At risk or Dormant."
              >
                Stage
                <InformationCircleIcon
                  className="size-3.5 opacity-60"
                  aria-hidden="true"
                />
              </span>
            </th>
            <th className="px-4 py-3 text-right font-medium whitespace-nowrap">
              <button
                type="button"
                onClick={onCycleSort}
                aria-label={
                  sortDir === "desc"
                    ? "Sorted by lifetime value, highest first. Sort lowest first"
                    : sortDir === "asc"
                      ? "Sorted by lifetime value, lowest first. Clear sort"
                      : "Sort by lifetime value"
                }
                title="On-chain lifetime value: the wallet's total portfolio value in USD at its last enrichment. A dash means it has not been enriched yet. Click to sort."
                className={cn(
                  "ml-auto inline-flex items-center gap-1 transition-colors hover:text-foreground",
                  sortDir && "text-foreground"
                )}
              >
                Value
                {sortDir === "desc" ? (
                  <ChevronDownIcon className="size-3.5" aria-hidden="true" />
                ) : sortDir === "asc" ? (
                  <ChevronUpIcon className="size-3.5" aria-hidden="true" />
                ) : (
                  <ChevronUpDownIcon
                    className="size-3.5 opacity-50"
                    aria-hidden="true"
                  />
                )}
              </button>
            </th>
            <th className="px-4 py-3 text-right font-medium whitespace-nowrap">
              Last seen
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const selected = selectedIds.includes(row.id);
            const lifetime =
              typeof row.lifetimeUsd === "number"
                ? formatUsd(row.lifetimeUsd)
                : "-";
            return (
              <tr
                key={row.id}
                role="button"
                tabIndex={0}
                onClick={() => onOpen(row.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") onOpen(row.id);
                }}
                className={cn(
                  "group/row cursor-pointer border-b border-border transition-colors last:border-0 hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none",
                  selected && "bg-primary/[0.04]"
                )}
              >
                <td className="py-3.5 pr-4">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => onToggle(row.id)}
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`Select ${row.displayName}`}
                      className={cn(
                        "size-4 shrink-0 cursor-pointer rounded border-border accent-primary transition-opacity",
                        selected
                          ? "opacity-100"
                          : "opacity-0 group-hover/row:opacity-100"
                      )}
                    />
                    <span className="flex min-w-0 items-center gap-2 text-left">
                      {row.hasNamedIdentity ? (
                        <>
                          <span className="font-medium text-foreground">
                            {row.displayName}
                          </span>
                          <span className="font-mono text-xs text-muted-foreground">
                            {row.walletShort}
                          </span>
                        </>
                      ) : row.walletFull ? (
                        <span className="font-mono text-foreground">
                          {row.walletShort}
                        </span>
                      ) : (
                        <span className="flex items-center gap-1.5 text-muted-foreground">
                          <EnvelopeIcon className="size-4" aria-hidden="true" />
                          No wallet
                        </span>
                      )}
                    </span>
                    <ChannelDots reach={row.reach} />
                    {row.walletFull ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onCopy(row);
                        }}
                        aria-label="Copy wallet address"
                        className="text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {copiedId === row.id ? (
                          <CheckIcon className="size-3.5" />
                        ) : (
                          <ClipboardDocumentIcon className="size-3.5" />
                        )}
                      </button>
                    ) : null}
                    {row.walletFull && row.chain ? (
                      <ChainIconCluster
                        chains={[row.chain]}
                        max={1}
                        className="shrink-0"
                      />
                    ) : null}
                    {row.walletFull && row.verified ? (
                      <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                        ZK
                      </span>
                    ) : !row.walletFull ? (
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                        Email only
                      </span>
                    ) : null}
                  </div>
                </td>
                <td className="px-4 py-3.5">
                  <StageBadge stage={row.stage} />
                </td>
                <td className="px-4 py-3.5 text-right tabular-nums text-foreground">
                  {lifetime}
                </td>
                <td className="px-4 py-3.5 text-right whitespace-nowrap text-muted-foreground">
                  {row.lastActive ?? "-"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
