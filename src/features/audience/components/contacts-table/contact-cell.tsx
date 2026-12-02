"use client";

import {
  CheckIcon,
  ClipboardDocumentIcon,
  EnvelopeIcon,
} from "@heroicons/react/24/outline";
import { memo } from "react";

import { cn } from "@/lib/utils";

import type { ContactRow } from "../../utils/contact-row";
import { ChainIconCluster } from "../icon-cluster";
import { ChannelDots } from "./channel-dots";

/**
 * The Contact column: a selection box that shows on hover (or when checked),
 * the contact's name or wallet, how it can be reached, a copy-wallet button,
 * its chain, and a ZK or "Email only" marker.
 *
 * The name is a button so a keyboard user can open the contact: the grid's
 * rows take a click but are not focusable themselves.
 */
export const ContactCell = memo(function ContactCell({
  row,
  selected,
  copied,
  onOpen,
  onToggle,
  onCopy,
}: {
  row: ContactRow;
  selected: boolean;
  copied: boolean;
  onOpen: (id: string) => void;
  onToggle: (id: string) => void;
  onCopy: (row: ContactRow) => void;
}) {
  return (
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
            : "opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100"
        )}
      />
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onOpen(row.id);
        }}
        className="flex min-w-0 items-center gap-2 rounded-sm text-left focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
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
          <span className="font-mono text-foreground">{row.walletShort}</span>
        ) : (
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <EnvelopeIcon className="size-4" aria-hidden="true" />
            No wallet
          </span>
        )}
      </button>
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
          {copied ? (
            <CheckIcon className="size-3.5" aria-hidden="true" />
          ) : (
            <ClipboardDocumentIcon className="size-3.5" aria-hidden="true" />
          )}
        </button>
      ) : null}
      {row.walletFull && row.chain ? (
        <ChainIconCluster chains={[row.chain]} max={1} className="shrink-0" />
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
  );
});
