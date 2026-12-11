"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { limitCopy } from "@/analytics/constants/dialog-copy";
import { useAnalyticsView } from "@/analytics/hooks/use-analytics-view";
import { useDashboardDialogs } from "@/analytics/stores/dashboard-dialogs.store";

/** Explains the custom dashboard limit. No price: that is not decided yet. */
export function LimitDialog() {
  const open = useDashboardDialogs((s) => s.limit);
  const closeLimit = useDashboardDialogs((s) => s.closeLimit);
  const { usage } = useAnalyticsView();
  const copy = limitCopy(Math.max(usage.limit, 0));
  return (
    <Dialog open={open} onOpenChange={(o) => !o && closeLimit()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{copy.title}</DialogTitle>
          <DialogDescription>{copy.body}</DialogDescription>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">{copy.help}</p>
        <DialogFooter>
          <Button onClick={closeLimit}>Got it</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
