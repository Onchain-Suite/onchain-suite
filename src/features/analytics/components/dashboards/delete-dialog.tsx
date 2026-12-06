"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { useDashboardCommands } from "@/analytics/hooks/use-dashboard-commands";
import { useDashboardDialogs } from "@/analytics/stores/dashboard-dialogs.store";

/** Confirm deleting a dashboard: its charts go, and so does every link to it. */
export function DeleteDashboardDialog() {
  const deleting = useDashboardDialogs((s) => s.deleting);
  const closeDelete = useDashboardDialogs((s) => s.closeDelete);
  const { confirmDelete } = useDashboardCommands();
  const name = deleting?.name ?? "";
  const charts = deleting?.chartCount ?? 0;
  return (
    <AlertDialog
      open={deleting !== null}
      onOpenChange={(o) => !o && closeDelete()}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “{name}”?</AlertDialogTitle>
          <AlertDialogDescription>
            This removes the dashboard and its {charts} chart
            {charts === 1 ? "" : "s"}. Any published link to it stops working.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            onClick={() => confirmDelete()}
          >
            Delete dashboard
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
