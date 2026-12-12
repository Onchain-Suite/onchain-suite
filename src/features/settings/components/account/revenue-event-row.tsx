import { Delete02Icon } from "@hugeicons/core-free-icons";
import { memo } from "react";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { REVENUE_EVENT_CATALOG_LIST_ID } from "@/settings/constants/revenue-events";
import { DEFAULT_REVENUE_AMOUNT_FIELD } from "@/settings/utils/project-value";
import type {
  RevenueEventDraftRow,
  RevenueEventRowErrors,
  RevenueEventRowPatch,
} from "@/settings/utils/revenue-event-rows";

interface RevenueEventRowProps {
  row: RevenueEventDraftRow;
  /** Validation messages for this row, if any. */
  errors: RevenueEventRowErrors | undefined;
  onChange: (id: string, patch: RevenueEventRowPatch) => void;
  onRemove: (id: string) => void;
}

/** One revenue event: name, amount field and a remove button. */
export const RevenueEventRow = memo(function RevenueEventRow({
  row,
  errors,
  onChange,
  onRemove,
}: RevenueEventRowProps) {
  const nameError = errors?.eventName;
  const fieldError = errors?.amountField;
  return (
    <li className="grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-start">
      <div>
        <Input
          aria-label="Event name"
          list={REVENUE_EVENT_CATALOG_LIST_ID}
          value={row.eventName}
          placeholder="Event name"
          aria-invalid={nameError ? true : undefined}
          onChange={(e) => onChange(row.id, { eventName: e.target.value })}
        />
        {nameError ? (
          <p className="mt-1 text-xs text-destructive">{nameError}</p>
        ) : null}
      </div>
      <div>
        <Input
          aria-label="Amount field"
          value={row.amountField}
          placeholder={DEFAULT_REVENUE_AMOUNT_FIELD}
          aria-invalid={fieldError ? true : undefined}
          onChange={(e) => onChange(row.id, { amountField: e.target.value })}
        />
        {fieldError ? (
          <p className="mt-1 text-xs text-destructive">{fieldError}</p>
        ) : null}
      </div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        aria-label={`Remove ${row.eventName || "event"}`}
        onClick={() => onRemove(row.id)}
      >
        <Icon icon={Delete02Icon} className="size-4" />
      </Button>
    </li>
  );
});
