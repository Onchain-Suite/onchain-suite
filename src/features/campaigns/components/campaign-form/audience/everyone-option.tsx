import { memo } from "react";

import { cn } from "@/lib/utils";

import { SelectionCheck } from "@/campaigns/components/campaign-form/audience/selection-check";

interface EveryoneOptionProps {
  allSelected: boolean;
  isWalletChannel: boolean;
  isTelegram: boolean;
  isPush: boolean;
  everyoneReachable: number | null;
  onToggle: () => void;
}

function describeEveryone(isTelegram: boolean, isPush: boolean): string {
  if (isTelegram) {
    return "Sends a Telegram message to every opted-in wallet, minus the exclusions below.";
  }
  if (isPush) {
    return "Sends an in-app push to every wallet signed in to the app, minus the exclusions below.";
  }
  return "Sends to every email-reachable contact, minus the exclusions below.";
}

export const EveryoneOption = memo(function EveryoneOption({
  allSelected,
  isWalletChannel,
  isTelegram,
  isPush,
  everyoneReachable,
  onToggle,
}: EveryoneOptionProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={cn(
        "flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-muted/40",
        allSelected && "bg-primary/[0.04]"
      )}
    >
      <SelectionCheck selected={allSelected} />
      <span className="min-w-0">
        <span className="block text-sm font-medium text-foreground">
          {isWalletChannel
            ? "Every connected wallet"
            : "Everyone with an email"}
          {everyoneReachable !== null
            ? ` · ${everyoneReachable.toLocaleString()}`
            : ""}
        </span>
        <span className="block text-xs text-muted-foreground">
          {describeEveryone(isTelegram, isPush)}
        </span>
      </span>
    </button>
  );
});
