"use client";

import { RefreshIcon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { isLikelyEmail } from "@/campaigns/utils/send-test";

const ArrowPathIcon = hugeicon(RefreshIcon, "ArrowPathIcon");

interface SendTestFieldProps {
  campaignId: string;
  recipient: string;
  onRecipientChange: (value: string) => void;
  isSending: boolean;
  onSend: () => void;
}

/** Inline test-recipient field, revealed by the Send a test button. */
export function SendTestField({
  campaignId,
  recipient,
  onRecipientChange,
  isSending,
  onSend,
}: SendTestFieldProps) {
  return (
    <div className="mt-3 flex gap-2 rounded-xl border border-border bg-muted/30 p-2">
      <Input
        id="campaign-test-recipient"
        type="email"
        inputMode="email"
        autoComplete="email"
        autoFocus
        placeholder="you@example.com"
        value={recipient}
        onChange={(e) => onRecipientChange(e.target.value)}
        onKeyDown={(e) => {
          // Enter here means "send the test", never "submit the wizard".
          // Without this, Enter bubbles to the form's submit button and
          // pops the send-campaign confirmation instead.
          if (e.key === "Enter") {
            e.preventDefault();
            if (isLikelyEmail(recipient) && !isSending) {
              onSend();
            }
          }
        }}
        disabled={!campaignId || isSending}
        className="h-9 flex-1 rounded-lg"
      />
      <Button
        type="button"
        size="sm"
        className="h-9 shrink-0 rounded-lg"
        disabled={!campaignId || isSending || !isLikelyEmail(recipient)}
        onClick={onSend}
      >
        {isSending ? (
          <ArrowPathIcon aria-hidden="true" className="h-4 w-4 animate-spin" />
        ) : (
          "Send test"
        )}
      </Button>
    </div>
  );
}
