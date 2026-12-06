"use client";

import { memo } from "react";

import { CheckIcon, ClipboardDocumentIcon } from "./report-icons";
import { useReportWalletCopy } from "@/intelligence/hooks/use-report-wallet-copy";
import { truncateMiddle } from "@/intelligence/utils/report-format";

interface WalletCellProps {
  value: string;
}

/** Wallet cell - shortened for display, one click copies the full address. */
export const WalletCell = memo(function WalletCell({ value }: WalletCellProps) {
  const { copied, copy } = useReportWalletCopy(value);

  return (
    <button
      type="button"
      onClick={copy}
      title={value}
      aria-label={`Copy ${value}`}
      className="inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 font-mono text-xs text-foreground transition-colors hover:bg-primary/10 hover:text-link"
    >
      {truncateMiddle(value, 8, 6)}
      {copied ? (
        <CheckIcon className="h-3 w-3 text-success" aria-hidden="true" />
      ) : (
        <ClipboardDocumentIcon
          className="h-3 w-3 text-muted-foreground"
          aria-hidden="true"
        />
      )}
    </button>
  );
});
