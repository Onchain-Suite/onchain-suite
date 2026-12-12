import { Button } from "@/components/ui/button";

import type { SenderIdentity } from "@/settings/contracts";
import type { SenderRenameControls } from "@/settings/hooks/use-sender-rename";
import type { SenderRowActions } from "@/settings/hooks/use-sender-row-actions";
import {
  canMakeDefault,
  canRecheck,
} from "@/settings/utils/sender-identity-view";

interface SenderRowButtonsProps {
  sender: SenderIdentity;
  actions: SenderRowActions;
  rename: SenderRenameControls;
}

export function SenderRowButtons({
  sender,
  actions,
  rename,
}: SenderRowButtonsProps) {
  return (
    <>
      {canMakeDefault(sender) ? (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => actions.makeDefault(sender.id)}
          disabled={actions.makeDefaultPending}
        >
          Make default
        </Button>
      ) : null}
      {canRecheck(sender) ? (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => actions.recheck(sender.id)}
          disabled={actions.recheckPending}
        >
          Recheck
        </Button>
      ) : null}
      <Button
        variant="ghost"
        size="sm"
        onClick={() => rename.start(sender)}
        disabled={rename.pending}
      >
        Rename
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => actions.remove(sender.id)}
        disabled={actions.removePending}
      >
        Remove
      </Button>
    </>
  );
}
