"use client";

import { Loading03Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";

export interface ImportProgressProps {
  label: string;
  onCancel: () => void;
}

/** An export in progress, with the Cancel that aborts it. */
export function ImportProgress({ label, onCancel }: ImportProgressProps) {
  return (
    <div
      role="status"
      className="flex flex-col items-center gap-3 py-10 text-center"
    >
      <Icon
        icon={Loading03Icon}
        className="size-5 animate-spin text-muted-foreground"
      />
      <p className="text-sm text-muted-foreground">{label}</p>
      <Button size="sm" variant="outline" onClick={onCancel}>
        Cancel
      </Button>
    </div>
  );
}
