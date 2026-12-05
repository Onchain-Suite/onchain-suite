import { SparklesIcon } from "@hugeicons/core-free-icons";
import { memo } from "react";

import { Icon } from "@/components/common";

import { CHAT_STARTER_CHIPS } from "@/features/intelligence/constants/chat";

interface ChatEmptyStateProps {
  onPick: (prompt: string) => void;
}

/** First-visit hero with starter prompts. */
export const ChatEmptyState = memo(function ChatEmptyState({
  onPick,
}: ChatEmptyStateProps) {
  return (
    <div className="flex flex-col items-center px-4 py-10 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl text-primary shadow-[0_20px_50px_-28px_color-mix(in_srgb,var(--primary)_80%,transparent)]">
        <Icon icon={SparklesIcon} className="h-6 w-6" />
      </div>
      <h2 className="mt-5 max-w-md text-xl font-medium tracking-[-0.02em] text-foreground">
        Ask anything about onchain activity
      </h2>
      <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
        Trace token holders, compare wallets, analyze gas - or cross-chain
        behaviour with email, push and campaign engagement, in plain English.
      </p>

      <div className="mt-6 grid w-full max-w-xl gap-2.5 sm:grid-cols-2">
        {CHAT_STARTER_CHIPS.map((chip) => (
          <button
            key={chip.title}
            type="button"
            onClick={() => onPick(chip.prompt)}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-border bg-muted/30 px-4 py-3 text-left text-sm text-foreground transition-colors hover:border-primary/30 hover:bg-primary/[0.06]"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Icon
                icon={chip.icon}
                className="h-4 w-4 shrink-0 text-muted-foreground"
              />
              <span className="min-w-0">{chip.title}</span>
            </span>
            <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              {chip.kind}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
});
