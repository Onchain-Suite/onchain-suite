import { memo } from "react";

import { StatusPill } from "../settings-card";
import { SenderRenameForm } from "./sender-rename-form";
import { SenderRowButtons } from "./sender-row-buttons";
import { ROSTER_ROW_CLASS } from "@/settings/constants/account-roster";
import type { SenderIdentity } from "@/settings/contracts";
import type {
  SenderRenameControls,
  SenderRenameDraft,
} from "@/settings/hooks/use-sender-rename";
import type { SenderRowActions } from "@/settings/hooks/use-sender-row-actions";
import {
  senderStatusLabel,
  senderStatusTone,
} from "@/settings/utils/sender-identity-view";

interface SenderIdentityRowProps {
  sender: SenderIdentity;
  /** The in-progress rename when this row is the one being renamed. */
  renaming: SenderRenameDraft | null;
  rename: SenderRenameControls;
  actions: SenderRowActions;
}

export const SenderIdentityRow = memo(function SenderIdentityRow({
  sender,
  renaming,
  rename,
  actions,
}: SenderIdentityRowProps) {
  return (
    <li className={ROSTER_ROW_CLASS}>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="truncate text-sm font-medium text-foreground">
            {sender.email}
          </span>
          {sender.isDefault ? (
            <StatusPill tone="neutral">Default</StatusPill>
          ) : null}
        </div>
        {renaming ? (
          <SenderRenameForm
            sender={sender}
            name={renaming.name}
            controls={rename}
          />
        ) : (
          <div className="truncate text-xs text-muted-foreground">
            {sender.name || <span className="italic">No display name</span>}
          </div>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <StatusPill tone={senderStatusTone(sender.status)}>
          {senderStatusLabel(sender.status)}
        </StatusPill>
        <SenderRowButtons sender={sender} actions={actions} rename={rename} />
      </div>
    </li>
  );
});
