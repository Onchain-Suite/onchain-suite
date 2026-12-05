"use client";

import { memo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { useAudienceTagsCreate } from "@/audience/hooks/use-audience-tags-create";

interface NewTagFormProps {
  onCancel: () => void;
}

/** Inline "New tag" card; the name draft lives here. */
export const NewTagForm = memo(function NewTagForm({
  onCancel,
}: NewTagFormProps) {
  const [name, setName] = useState("");
  const create = useAudienceTagsCreate(() => {
    setName("");
    onCancel();
  });

  const cancel = () => {
    setName("");
    onCancel();
  };
  const submit = () => {
    const n = name.trim();
    if (!n) {
      toast.error("Name your tag.");
      return;
    }
    create.mutate(n);
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
      <p className="text-sm font-semibold text-foreground">New tag</p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex-1 space-y-1.5">
          <label
            htmlFor="new-tag-name"
            className="text-sm font-medium text-foreground"
          >
            Name
          </label>
          <Input
            id="new-tag-name"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. whale"
            className="h-10 rounded-lg"
          />
        </div>
        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={create.isPending}
            onClick={cancel}
          >
            Cancel
          </Button>
          <Button size="sm" disabled={create.isPending} onClick={submit}>
            {create.isPending ? "Creating…" : "Create tag"}
          </Button>
        </div>
      </div>
    </div>
  );
});
