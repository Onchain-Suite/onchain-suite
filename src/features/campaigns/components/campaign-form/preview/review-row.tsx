"use client";

import { Tick02Icon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

const CheckIcon = hugeicon(Tick02Icon, "CheckIcon");

interface ReviewRowProps {
  label: string;
  value: string;
  onEdit?: () => void;
}

/** One line of the review checklist: a satisfied check, a label/value, and an
 *  optional jump-back-to-edit link. */
export function ReviewRow({ label, value, onEdit }: ReviewRowProps) {
  return (
    <div className="flex items-start justify-between gap-3 px-4 py-2.5">
      <div className="flex min-w-0 items-start gap-2.5">
        <span
          aria-hidden="true"
          className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"
        >
          <CheckIcon className="h-2.5 w-2.5" />
        </span>
        <div className="min-w-0">
          <div className="text-sm font-medium text-foreground">{label}</div>
          <div className="truncate text-xs text-muted-foreground">{value}</div>
        </div>
      </div>
      {onEdit ? (
        <button
          type="button"
          onClick={onEdit}
          className="shrink-0 text-xs font-medium text-link hover:underline"
        >
          Edit
        </button>
      ) : null}
    </div>
  );
}
