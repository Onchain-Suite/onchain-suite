"use client";

import { RefreshIcon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

import { PUBLISH_TITLE } from "@/automation/constants/builder-bar";
import { SaveBlockedReason } from "@/presend/client";

const ArrowPathIcon = hugeicon(RefreshIcon, "ArrowPathIcon");

interface PublishButtonProps {
  saving: boolean;
  publishing: boolean;
  onPublish: () => void;
  /** Set while the email editor refuses a save; Publish waits. */
  saveBlockedReason?: string | null;
}

/** Save and make the changes live. */
export function PublishButton({
  saving,
  publishing,
  onPublish,
  saveBlockedReason,
}: PublishButtonProps) {
  return (
    <SaveBlockedReason reason={saveBlockedReason}>
      <Button
        size="sm"
        onClick={onPublish}
        disabled={saving || publishing || Boolean(saveBlockedReason)}
        title={saveBlockedReason ? undefined : PUBLISH_TITLE}
      >
        {(saving || publishing) && (
          <ArrowPathIcon aria-hidden="true" className="animate-spin" />
        )}
        Publish
      </Button>
    </SaveBlockedReason>
  );
}
