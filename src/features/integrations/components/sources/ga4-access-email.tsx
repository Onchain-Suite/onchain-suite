"use client";

import { CopyButton } from "@/components/common/copy-button";
import { Button } from "@/components/ui/button";

interface Ga4AccessEmailProps {
  /** The workspace account's email, or null while it is not created yet. */
  email: string | null;
  /** Create the account (POST). Only offered while `email` is null. */
  onRequest: () => void;
  pending: boolean;
  failed: boolean;
}

/**
 * Step 1 of the GA4 workspace-account flow: the email to add as a Viewer,
 * with a copy button. Until the workspace has an account, a button creates it
 * on request, because Google caps accounts per project and opening the form
 * must not spend one.
 */
export function Ga4AccessEmail({
  email,
  onRequest,
  pending,
  failed,
}: Ga4AccessEmailProps) {
  if (email) {
    return (
      <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2">
        <code className="min-w-0 truncate font-mono text-[13px] text-foreground">
          {email}
        </code>
        <CopyButton value={email} label="Copy the GA4 viewer email" />
      </div>
    );
  }

  return (
    <div className="mt-1.5 flex flex-col items-start gap-1.5">
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={pending}
        onClick={onRequest}
      >
        {pending ? "Getting your access email…" : "Get your access email"}
      </Button>
      {failed ? (
        <p className="text-xs text-destructive" role="alert">
          Could not get the access email. Try again.
        </p>
      ) : null}
    </div>
  );
}
