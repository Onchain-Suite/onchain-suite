import { memo } from "react";

import { cn } from "@/lib/utils";

import { FieldInspector } from "./field-inspector";
import { FORMS_FARCASTER_ENABLED } from "@/forms/config";
import { FIELD_PALETTE } from "@/forms/constants/form-builder";
import type { FormCaptureType } from "@/forms/forms.catalog";
import type { CaptureFieldSpec, CaptureFieldType } from "@/forms/forms.service";

interface FieldsPanelProps {
  captureType: FormCaptureType;
  fields: CaptureFieldSpec[];
  selectedField: CaptureFieldSpec | null;
  onAdd: (type: CaptureFieldType, defaultLabel: string) => void;
  onPatch: (key: string, patch: Partial<CaptureFieldSpec>) => void;
  onRemove: (key: string) => void;
}

export const FieldsPanel = memo(function FieldsPanel({
  captureType,
  fields,
  selectedField,
  onAdd,
  onPatch,
  onRemove,
}: FieldsPanelProps) {
  const isLead = captureType === "lead";
  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Add a field
        </p>
        <div className="grid grid-cols-2 gap-2">
          {FIELD_PALETTE.filter(
            (f) => f.type !== "farcaster" || FORMS_FARCASTER_ENABLED
          ).map((item) => {
            const gated = Boolean(item.identityOnly) && isLead;
            const dupe =
              item.type === "wallet" && fields.some((f) => f.type === "wallet");
            const disabled = gated || dupe;
            return (
              <button
                key={item.type}
                type="button"
                disabled={disabled}
                onClick={() => onAdd(item.type, item.defaultLabel)}
                className={cn(
                  "flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2.5 text-left text-sm text-foreground transition-colors",
                  disabled
                    ? "cursor-not-allowed opacity-40"
                    : "hover:border-primary/40 hover:bg-muted/40"
                )}
              >
                <item.icon
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                {item.label}
              </button>
            );
          })}
        </div>
        {isLead ? (
          <p className="text-xs leading-relaxed text-muted-foreground">
            Wallet &amp; social fields are available on Identity capture forms.
            Switch type under Settings.
          </p>
        ) : null}
      </div>

      {selectedField ? (
        <FieldInspector
          field={selectedField}
          onPatch={onPatch}
          onRemove={onRemove}
        />
      ) : (
        <p className="rounded-lg border border-dashed border-border p-3 text-xs leading-relaxed text-muted-foreground">
          Select a field in the preview to edit its label, mark it required, or
          remove it. Reorder with the ↑↓ controls.
        </p>
      )}
    </div>
  );
});
