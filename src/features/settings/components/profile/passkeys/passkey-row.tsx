"use client";

import {
  Cancel01Icon,
  Delete02Icon,
  Edit02Icon,
  FingerPrintIcon as FingerPrintGlyph,
  RefreshIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { memo } from "react";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import type { PasskeyRecord } from "@/lib/passkey";

import { usePasskeyRename } from "@/settings/hooks/use-passkey-rename";
import { formatProfileDate } from "@/settings/utils/profile-dates";

const ArrowPathIcon = hugeicon(RefreshIcon, "ArrowPathIcon");
const CheckIcon = hugeicon(Tick02Icon, "CheckIcon");
const FingerPrintIcon = hugeicon(FingerPrintGlyph, "FingerPrintIcon");
const PencilIcon = hugeicon(Edit02Icon, "PencilIcon");
const TrashIcon = hugeicon(Delete02Icon, "TrashIcon");
const XMarkIcon = hugeicon(Cancel01Icon, "XMarkIcon");

interface PasskeyRowProps {
  passkey: PasskeyRecord;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
  renaming: boolean;
  deleting: boolean;
}

const PasskeyRow = memo(function PasskeyRow({
  passkey,
  onRename,
  onDelete,
  renaming,
  deleting,
}: PasskeyRowProps) {
  const rename = usePasskeyRename({ passkey, onRename });
  const createdLabel = formatProfileDate(passkey.createdAt, "short");

  return (
    <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-background/60 px-4 py-3">
      <FingerPrintIcon
        className="h-5 w-5 shrink-0 text-muted-foreground"
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">
        {rename.isEditing ? (
          <Input
            value={rename.draftName}
            onChange={(e) => rename.setDraftName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") rename.submit();
              if (e.key === "Escape") rename.cancel();
            }}
            className="h-8 bg-background"
            autoFocus
            aria-label="Passkey name"
          />
        ) : (
          <>
            <p className="truncate text-sm font-medium text-foreground">
              {passkey.name ?? "Unnamed passkey"}
            </p>
            <p className="text-xs text-muted-foreground">
              {createdLabel ? `Added ${createdLabel}` : "Registered passkey"}
              {passkey.backedUp ? " · Synced" : ""}
            </p>
          </>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {rename.isEditing ? (
          <>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={rename.submit}
              aria-label="Save passkey name"
            >
              <CheckIcon className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={rename.cancel}
              aria-label="Cancel rename"
            >
              <XMarkIcon className="h-4 w-4" aria-hidden="true" />
            </Button>
          </>
        ) : (
          <>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-foreground"
              onClick={rename.startEditing}
              disabled={renaming || deleting}
              aria-label={`Rename passkey ${passkey.name ?? ""}`}
            >
              {renaming ? (
                <ArrowPathIcon
                  className="h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <PencilIcon className="h-4 w-4" aria-hidden="true" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-destructive"
              onClick={() => onDelete(passkey.id)}
              disabled={renaming || deleting}
              aria-label={`Delete passkey ${passkey.name ?? ""}`}
            >
              {deleting ? (
                <ArrowPathIcon
                  className="h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <TrashIcon className="h-4 w-4" aria-hidden="true" />
              )}
            </Button>
          </>
        )}
      </div>
    </div>
  );
});

export default PasskeyRow;
