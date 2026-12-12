import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { SENDER_NAME_MAX_LENGTH } from "@/settings/constants/sender-identities";
import type { SenderIdentity } from "@/settings/contracts";
import type { SenderRenameControls } from "@/settings/hooks/use-sender-rename";
import { isRenameUnchanged } from "@/settings/utils/sender-identity-view";

interface SenderRenameFormProps {
  sender: SenderIdentity;
  /** The name typed so far. */
  name: string;
  controls: SenderRenameControls;
}

export function SenderRenameForm({
  sender,
  name,
  controls,
}: SenderRenameFormProps) {
  return (
    <form
      className="mt-1 flex items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        controls.submit();
      }}
    >
      <Input
        autoFocus
        value={name}
        maxLength={SENDER_NAME_MAX_LENGTH}
        placeholder="Sender name"
        aria-label={`Display name for ${sender.email}`}
        onChange={(e) => controls.change(sender.id, e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") controls.cancel();
        }}
        className="h-8 max-w-[260px] text-xs"
      />
      <Button
        type="submit"
        size="sm"
        disabled={controls.pending || isRenameUnchanged(name, sender.name)}
      >
        Save
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={controls.cancel}
        disabled={controls.pending}
      >
        Cancel
      </Button>
    </form>
  );
}
