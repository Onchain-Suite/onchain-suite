"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { NAME_DIALOG_COPY } from "@/analytics/constants/dialog-copy";
import { useDashboardCommands } from "@/analytics/hooks/use-dashboard-commands";
import { useDashboardDialogs } from "@/analytics/stores/dashboard-dialogs.store";

/** Name a new dashboard, or rename one. */
export function NameDialog() {
  const naming = useDashboardDialogs((s) => s.naming);
  const closeNaming = useDashboardDialogs((s) => s.closeNaming);
  return (
    <Dialog open={naming !== null} onOpenChange={(o) => !o && closeNaming()}>
      <DialogContent className="sm:max-w-md">
        {/* Content mounts on open, so the field starts from the name each time. */}
        <NameForm
          initial={naming?.mode === "rename" ? naming.target.name : ""}
        />
      </DialogContent>
    </Dialog>
  );
}

interface NameFormProps {
  initial: string;
}

function NameForm({ initial }: NameFormProps) {
  const [name, setName] = useState(initial);
  const mode = useDashboardDialogs((s) => s.naming?.mode ?? "new");
  const closeNaming = useDashboardDialogs((s) => s.closeNaming);
  const { confirmName, savingName } = useDashboardCommands();
  const copy = NAME_DIALOG_COPY[mode];
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) confirmName(name.trim());
      }}
      className="grid gap-4"
    >
      <DialogHeader>
        <DialogTitle>{copy.title}</DialogTitle>
        <DialogDescription>{copy.description}</DialogDescription>
      </DialogHeader>
      <input
        autoFocus
        aria-label="Dashboard name"
        className="an-input"
        placeholder="Weekly growth review"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <DialogFooter>
        <Button type="button" variant="outline" onClick={closeNaming}>
          Cancel
        </Button>
        <Button type="submit" disabled={savingName || !name.trim()}>
          {copy.confirmLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}
