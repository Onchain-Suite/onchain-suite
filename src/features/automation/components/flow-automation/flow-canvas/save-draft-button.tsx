"use client";

import { RefreshIcon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

const ArrowPathIcon = hugeicon(RefreshIcon, "ArrowPathIcon");

interface SaveDraftButtonProps {
  saving: boolean;
  onSave: () => void;
}

/** First save of a new automation; later edits save themselves. */
export function SaveDraftButton({ saving, onSave }: SaveDraftButtonProps) {
  return (
    <Button variant="outline" size="sm" onClick={onSave} disabled={saving}>
      {saving && <ArrowPathIcon aria-hidden="true" className="animate-spin" />}
      Save draft
    </Button>
  );
}
