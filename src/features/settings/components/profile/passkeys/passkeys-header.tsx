"use client";

import { PlusSignIcon } from "@hugeicons/core-free-icons";
import { memo } from "react";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

const PlusIcon = hugeicon(PlusSignIcon, "PlusIcon");

interface PasskeysHeaderProps {
  showAddButton: boolean;
  addDisabled: boolean;
  onAdd: () => void;
}

const PasskeysHeader = memo(function PasskeysHeader({
  showAddButton,
  addDisabled,
  onAdd,
}: PasskeysHeaderProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-sm font-medium text-foreground">Passkeys</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Sign in with your device&apos;s fingerprint, face, or screen lock.
        </p>
      </div>
      {showAddButton ? (
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
          onClick={onAdd}
          disabled={addDisabled}
        >
          <PlusIcon className="h-4 w-4" aria-hidden="true" />
          Add passkey
        </Button>
      ) : null}
    </div>
  );
});

export default PasskeysHeader;
