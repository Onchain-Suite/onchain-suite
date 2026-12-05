import { memo } from "react";

import { Button } from "@/components/ui/button";

import {
  CUSTOM_EVENTS_CURL,
  type InAppCopyKind,
} from "@/settings/constants/inapp-settings";

interface CustomEventsProps {
  copied: InAppCopyKind | null;
  onCopy: (kind: InAppCopyKind, value: string) => Promise<void>;
}

/**
 * Custom Events API: ingestion is backend-abstracted (POST /events, secret-key
 * auth); the dashboard only documents the call.
 */
const CustomEvents = memo(function CustomEvents({
  copied,
  onCopy,
}: CustomEventsProps) {
  return (
    <section className="space-y-3 border-t border-border/60 pt-6">
      <div>
        <h3 className="text-sm font-semibold text-foreground">Custom Events</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Send product events from your backend - they trigger automations and
          power in-app messaging.
        </p>
        <div className="mt-1.5 font-mono text-xs text-muted-foreground">
          POST /events · secret-key auth
        </div>
      </div>
      <div className="space-y-3">
        <div className="rounded-xl border border-border/60 bg-background/60 p-3">
          <div className="flex items-start justify-between gap-2">
            <pre className="min-w-0 flex-1 overflow-x-auto whitespace-pre rounded-lg bg-muted px-3 py-2 text-xs leading-5 text-foreground">
              {CUSTOM_EVENTS_CURL}
            </pre>
            <Button
              variant="outline"
              size="sm"
              className="shrink-0"
              type="button"
              onClick={() => onCopy("curl", CUSTOM_EVENTS_CURL)}
            >
              {copied === "curl" ? "Copied" : "Copy"}
            </Button>
          </div>
        </div>
        <p className="text-xs leading-5 text-muted-foreground">
          Authenticate with a secret key from the Developer API card (`sk_test_`
          keys dry-run - nothing sends). Identify the contact by wallet, email,
          or externalId. Events match automations with an{" "}
          <span className="font-medium">App event</span> trigger by name and
          appear in Intelligence as{" "}
          <code className="rounded bg-muted px-1">app_events</code>. Batch up to
          100 with <code className="rounded bg-muted px-1">/events/batch</code>.
        </p>
      </div>
    </section>
  );
});

export default CustomEvents;
