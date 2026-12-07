"use client";

import { Tick02Icon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

import type { BuilderSaveState } from "@/automation/types/builder-bar";

const CheckIcon = hugeicon(Tick02Icon, "CheckIcon");

interface BuilderSaveStatusProps {
  saveState: Exclude<BuilderSaveState, "idle">;
}

/** "Saving…", "Not saved" or "Saved" next to the name. */
export function BuilderSaveStatus({ saveState }: BuilderSaveStatusProps) {
  return (
    <span className="ab-saved">
      {saveState === "saving" ? (
        "Saving…"
      ) : saveState === "error" ? (
        "Not saved"
      ) : (
        <>
          <CheckIcon aria-hidden="true" className="h-3 w-3" />
          Saved
        </>
      )}
    </span>
  );
}
