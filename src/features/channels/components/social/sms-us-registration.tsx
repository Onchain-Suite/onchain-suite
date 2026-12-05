"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

import { RegistrationDialog } from "./sms-us-registration/registration-dialog";
import { RESTARTABLE_STAGES } from "@/channels/constants/sms-registration";
import { useSmsRegistrationStatus } from "@/channels/hooks/use-sms-registration-status";

/**
 * US texting registration (A2P 10DLC) for a number OnChain Suite set up. US
 * carriers block marketing texts from unregistered numbers; registering takes
 * a few days to a few weeks of review and runs on its own once submitted.
 */
export function SmsUsRegistration() {
  const {
    organizationId,
    status: s,
    setStatus,
    refresh,
  } = useSmsRegistrationStatus();
  const [open, setOpen] = useState(false);

  if (!s?.available) return null;
  const canSubmit = !s.stage || RESTARTABLE_STAGES.has(s.stage);
  const done = s.stage === "COMPLETE";

  return (
    <div className="space-y-3 rounded-xl border border-border bg-card p-4">
      <div className="space-y-1">
        <h3 className="text-sm font-medium text-foreground">
          US texting registration
        </h3>
        <p className="text-xs text-muted-foreground">
          {s.stage
            ? s.hint
            : "US carriers block marketing texts from unregistered numbers. Register your business once to text US phones."}
        </p>
      </div>

      {s.lastError && !done ? (
        <p className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
          {s.lastError}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {canSubmit ? (
          <Button size="sm" onClick={() => setOpen(true)}>
            {s.stage ? "Fix and resubmit" : "Register"}
          </Button>
        ) : null}
        {s.stage && !canSubmit && !done ? (
          <Button
            size="sm"
            variant="outline"
            disabled={refresh.isPending}
            onClick={() => refresh.mutate()}
          >
            {refresh.isPending ? "Checking..." : "Check now"}
          </Button>
        ) : null}
      </div>

      <RegistrationDialog
        open={open}
        onOpenChange={setOpen}
        organizationId={organizationId}
        onSubmitted={setStatus}
      />
    </div>
  );
}
