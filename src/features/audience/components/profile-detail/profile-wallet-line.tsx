"use client";

import { memo, useState } from "react";

import {
  ArrowTopRightOnSquareIcon,
  CheckCircleIcon,
  ClipboardDocumentIcon,
} from "@/audience/components/profile-detail/profile-detail-icons";

interface ProfileWalletLineProps {
  email: string;
  hasEmailChannel: boolean;
  wallet: string;
  walletFull: string;
}

export const ProfileWalletLine = memo(function ProfileWalletLine({
  email,
  hasEmailChannel,
  wallet,
  walletFull,
}: ProfileWalletLineProps) {
  const [copied, setCopied] = useState(false);

  const copyWallet = () => {
    if (!walletFull) return;
    navigator.clipboard.writeText(walletFull).catch(() => undefined);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <span className="break-all">{hasEmailChannel ? email : "No email"}</span>
      {wallet.length > 0 && (
        <>
          <span className="text-muted-foreground/50">|</span>
          <span
            className="font-mono text-xs text-muted-foreground"
            title={walletFull}
          >
            {wallet}
          </span>
        </>
      )}
      {walletFull.length > 0 && (
        <>
          <button
            onClick={copyWallet}
            className="hover:text-foreground transition-colors"
            aria-label="Copy wallet address"
          >
            {copied ? (
              <CheckCircleIcon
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
          <a
            href={`https://etherscan.io/address/${walletFull}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-foreground transition-colors"
            aria-label="Open wallet in explorer"
          >
            <ArrowTopRightOnSquareIcon
              className="h-3.5 w-3.5"
              aria-hidden="true"
            />
          </a>
        </>
      )}
    </>
  );
});
