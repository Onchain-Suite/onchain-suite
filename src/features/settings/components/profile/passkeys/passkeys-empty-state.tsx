"use client";

import { PlusSignIcon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

const PlusIcon = hugeicon(PlusSignIcon, "PlusIcon");

interface PasskeysEmptyStateProps {
  /** `null` until the browser is known; the CTA shows only when supported. */
  webAuthnSupported: boolean | null;
  isAdding: boolean;
  addDisabled: boolean;
  onAdd: () => void;
}

const PasskeysEmptyState = ({
  webAuthnSupported,
  isAdding,
  addDisabled,
  onAdd,
}: PasskeysEmptyStateProps) => (
  <div className="flex flex-col gap-3 rounded-xl border border-dashed border-border/60 bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
    <p className="text-sm text-muted-foreground">
      No passkeys yet
      {webAuthnSupported ? " - add one to sign in without a password." : "."}
    </p>
    {webAuthnSupported && !isAdding ? (
      <Button
        size="sm"
        className="shrink-0 gap-2"
        onClick={onAdd}
        disabled={addDisabled}
      >
        <PlusIcon className="h-4 w-4" aria-hidden="true" />
        Add passkey
      </Button>
    ) : null}
  </div>
);

export default PasskeysEmptyState;
