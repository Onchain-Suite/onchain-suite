"use client";

import {
  Copy01Icon,
  Mail01Icon,
  Tick02Icon,
  Wallet01Icon,
} from "@hugeicons/core-free-icons";
import { memo } from "react";

import { Icon } from "@/components/common";

import { ChainIconCluster } from "../icon-cluster";
import { useContactRowActions } from "./row-actions";
import { resolveChainLabel } from "@/features/audience/utils";
import type { ContactRow } from "@/features/audience/utils/contact-row";

/** Up to two letters from a name, for the tile; null when there are none. */
function initialsOf(name: string): string | null {
  const words = name.replace(/\.(eth|sol|base)$/i, "").match(/[\p{L}\p{N}]+/gu);
  if (!words?.length) return null;
  const letters =
    words.length > 1 ? words[0][0] + words[1][0] : words[0].slice(0, 2);
  return letters.toUpperCase();
}

/** A small square at the start of the row: initials, or what the contact is. */
function ContactTile({ row }: { row: ContactRow }) {
  const initials = row.hasNamedIdentity ? initialsOf(row.displayName) : null;
  return (
    <span
      aria-hidden="true"
      className="grid size-8 shrink-0 place-items-center rounded-lg border border-border bg-muted text-[11px] font-semibold text-muted-foreground"
    >
      {initials ?? (
        <Icon
          icon={row.walletFull ? Wallet01Icon : Mail01Icon}
          className="size-4"
        />
      )}
    </span>
  );
}

function Dot() {
  return (
    <span
      aria-hidden="true"
      className="size-1 shrink-0 rounded-full bg-muted-foreground/40"
    />
  );
}

/**
 * The Contact column: a tile, then the name (or wallet) as a button that
 * opens the contact, with a muted line under it: the chain and wallet, a
 * copy-wallet button, and a ZK or "Email only" marker.
 *
 * The name is a button so a keyboard user can open the contact: the grid's
 * rows take a click but are not focusable themselves.
 */
export const ContactCell = memo(function ContactCell({
  row,
}: {
  row: ContactRow;
}) {
  const { open, copyWallet, copiedId } = useContactRowActions();
  const copied = copiedId === row.id;
  const chainLabel = row.chain ? resolveChainLabel(row.chain) : null;

  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <ContactTile row={row} />
      <div className="flex min-w-0 flex-col gap-0.5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            open(row.id);
          }}
          className={`w-fit max-w-full cursor-pointer truncate rounded-sm text-left font-medium text-foreground underline-offset-2 transition-colors hover:text-link hover:underline focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none${
            row.walletFull && !row.hasNamedIdentity ? " font-mono" : ""
          }`}
        >
          {row.displayName || "Unnamed contact"}
        </button>
        <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
          {row.walletFull ? (
            <>
              {row.chain ? (
                <ChainIconCluster
                  chains={[row.chain]}
                  max={1}
                  className="shrink-0"
                />
              ) : null}
              <span
                className={
                  row.hasNamedIdentity ? "truncate font-mono" : "truncate"
                }
              >
                {row.hasNamedIdentity
                  ? row.walletShort
                  : (chainLabel ?? "Wallet")}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  copyWallet(row);
                }}
                aria-label="Copy wallet address"
                className="shrink-0 rounded-sm transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <Icon
                  icon={copied ? Tick02Icon : Copy01Icon}
                  className="size-3.5"
                />
              </button>
              {row.verified ? (
                <>
                  <Dot />
                  <span className="font-semibold text-link">ZK</span>
                </>
              ) : null}
            </>
          ) : (
            <>
              <span className="shrink-0">Email only</span>
              {row.email ? (
                <>
                  <Dot />
                  <span className="truncate">{row.email}</span>
                </>
              ) : null}
            </>
          )}
        </span>
      </div>
    </div>
  );
});
