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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { BUILT_IN_PAGES } from "@/analytics/constants/built-in-pages";
import { NAME_DIALOG_COPY } from "@/analytics/constants/dialog-copy";
import type { BuiltInDashboardId } from "@/analytics/contracts";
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

interface NameDraft {
  name: string;
  /** "empty", or a built-in page whose charts the new dashboard starts with. */
  startFrom: "empty" | BuiltInDashboardId;
}

function NameForm({ initial }: NameFormProps) {
  const [draft, setDraft] = useState<NameDraft>({
    name: initial,
    startFrom: "empty",
  });
  const { name, startFrom } = draft;
  const mode = useDashboardDialogs((s) => s.naming?.mode ?? "new");
  const closeNaming = useDashboardDialogs((s) => s.closeNaming);
  const { confirmName, savingName } = useDashboardCommands();
  const copy = NAME_DIALOG_COPY[mode];
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) {
          confirmName(
            name.trim(),
            startFrom === "empty" ? undefined : startFrom
          );
        }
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
        onChange={(e) => setDraft({ ...draft, name: e.target.value })}
      />
      {mode === "new" ? (
        <div className="grid gap-1.5 text-[13px] font-medium text-foreground">
          <span aria-hidden="true">Start with</span>
          <Select
            value={startFrom}
            onValueChange={(v) =>
              setDraft({ ...draft, startFrom: v as NameDraft["startFrom"] })
            }
          >
            <SelectTrigger aria-label="Start with" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="empty">An empty dashboard</SelectItem>
              {BUILT_IN_PAGES.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  The charts from {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}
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
