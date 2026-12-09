"use client";

import { useState } from "react";

import { Alert, AlertDescription } from "@/components/reui/alert";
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
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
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
        <Alert variant="destructive">
          <AlertDescription className="text-destructive">
            {s.lastError}
          </AlertDescription>
        </Alert>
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
    </section>
  );
}
