import { Delete02Icon, Mail01Icon } from "@hugeicons/core-free-icons";
import { memo } from "react";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

import { ApplyTagsPopover } from "@/audience/components/apply-tags-popover";
import { EnrichSelectedControl } from "@/audience/components/enrich-selected-control";

const EnvelopeIcon = hugeicon(Mail01Icon, "EnvelopeIcon");
const TrashIcon = hugeicon(Delete02Icon, "TrashIcon");

interface SelectionActionsProps {
  recipientCount: number;
  availableTags: string[];
  applyingTags: boolean;
  selectedWallets: string[];
  deleting: boolean;
  onCompose: () => void;
  onApplyTags: (tags: string[]) => Promise<void>;
  onEnqueued: () => void;
  onDelete: () => void;
}

const TAG_TRIGGER = (
  <Button size="sm" variant="outline" className="rounded-lg">
    Tag
  </Button>
);

/** Bulk actions that take the contacts toolbar's slot while rows are selected. */
export const SelectionActions = memo(function SelectionActions({
  recipientCount,
  availableTags,
  applyingTags,
  selectedWallets,
  deleting,
  onCompose,
  onApplyTags,
  onEnqueued,
  onDelete,
}: SelectionActionsProps) {
  return (
    <>
      <Button
        size="sm"
        variant="outline"
        className="rounded-lg"
        disabled={recipientCount === 0}
        onClick={onCompose}
      >
        <EnvelopeIcon className="mr-1.5 size-4" aria-hidden="true" />
        Compose
      </Button>
      <ApplyTagsPopover
        availableTags={availableTags}
        isApplying={applyingTags}
        onApply={onApplyTags}
        trigger={TAG_TRIGGER}
      />
      {selectedWallets.length > 0 ? (
        <EnrichSelectedControl
          walletAddresses={selectedWallets}
          onEnqueued={onEnqueued}
        />
      ) : null}
      <Button
        size="sm"
        variant="outline"
        className="rounded-lg text-destructive hover:text-destructive"
        disabled={deleting}
        onClick={onDelete}
      >
        <TrashIcon className="mr-1.5 size-4" aria-hidden="true" />
        Delete
      </Button>
    </>
  );
});
