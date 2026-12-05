"use client";

import { useState } from "react";
import type { UseFormReturn } from "react-hook-form";

import { SendTestField } from "@/campaigns/components/campaign-form/preview/send-test-field";
import { SendTestToggle } from "@/campaigns/components/campaign-form/preview/send-test-toggle";
import { useSendTest } from "@/campaigns/hooks/use-send-test";
import type { CampaignFormData } from "@/campaigns/validations";

interface PreviewPaneHeaderProps {
  form: UseFormReturn<CampaignFormData>;
  campaignId: string;
  heading: string;
  /** Email only: wallet channels cannot send a test. */
  canSendTest: boolean;
}

/** Heading plus the send-a-test control. The draft address lives here, so
 *  typing re-renders only this header, never the preview below it. */
export function PreviewPaneHeader({
  form,
  campaignId,
  heading,
  canSendTest,
}: PreviewPaneHeaderProps) {
  const [showTestField, setShowTestField] = useState(false);
  const { recipient, setRecipient, isSending, send } = useSendTest(
    form,
    campaignId
  );

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <div className="text-sm font-medium text-foreground">{heading}</div>
        {canSendTest ? (
          <SendTestToggle
            open={showTestField}
            onToggle={() => setShowTestField((v) => !v)}
          />
        ) : null}
      </div>

      {canSendTest && showTestField ? (
        <SendTestField
          campaignId={campaignId}
          recipient={recipient}
          onRecipientChange={setRecipient}
          isSending={isSending}
          onSend={send}
        />
      ) : null}
    </>
  );
}
