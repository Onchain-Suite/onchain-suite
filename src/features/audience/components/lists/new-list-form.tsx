"use client";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** The inline "New list" form on the Lists tab (no modal, per convention). */
export function NewListForm({
  name,
  onNameChange,
  pending,
  onCancel,
  onCreate,
}: {
  name: string;
  onNameChange: (name: string) => void;
  pending: boolean;
  onCancel: () => void;
  /** Called with the trimmed, non-empty name. */
  onCreate: (name: string) => void;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
      <p className="text-sm font-semibold text-foreground">New list</p>
      <div className="mt-3">
        <div className="space-y-1.5">
          <label
            htmlFor="new-list-name"
            className="text-sm font-medium text-foreground"
          >
            Name
          </label>
          <Input
            id="new-list-name"
            autoFocus
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            placeholder="e.g. Newsletter subscribers"
            className="h-10 rounded-lg"
          />
        </div>
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={pending}
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button
          size="sm"
          disabled={pending}
          onClick={() => {
            const trimmed = name.trim();
            if (trimmed.length === 0) {
              toast.error("Name your list.");
              return;
            }
            onCreate(trimmed);
          }}
        >
          {pending ? "Creating…" : "Create list"}
        </Button>
      </div>
    </div>
  );
}
