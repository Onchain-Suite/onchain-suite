"use client";

import { Alert02Icon } from "@hugeicons/core-free-icons";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import type { Dashboard } from "@/analytics/contracts";
import {
  useDashboardActions,
  useDashboardLinks,
} from "@/analytics/hooks/use-dashboards";

const ExclamationTriangleIcon = hugeicon(
  Alert02Icon,
  "ExclamationTriangleIcon"
);

export interface PublishDialogProps {
  open: boolean;
  dashboard: Dashboard;
  onClose: () => void;
}

/** Publish a read-only link to a dashboard, and turn existing links off. */
export function PublishDialog({
  open,
  dashboard,
  onClose,
}: PublishDialogProps) {
  const [title, setTitle] = useState(dashboard.name);
  useEffect(() => {
    if (open) setTitle(dashboard.name);
  }, [open, dashboard.name]);
  const links = useDashboardLinks(dashboard.id, open);
  const { publish, revoke, local } = useDashboardActions();
  const added = dashboard.charts.length;
  const what = dashboard.builtIn
    ? `The ${dashboard.name} tab's charts${added ? ` and ${added} you added` : ""}`
    : `${added} chart${added === 1 ? "" : "s"}`;
  const nothing = !dashboard.builtIn && added === 0;

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    } catch {
      toast.error("Copy failed");
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Publish this dashboard</DialogTitle>
          <DialogDescription>
            {what}, recomputed live every time the link opens.
          </DialogDescription>
        </DialogHeader>
        <input
          aria-label="Name on the public page"
          className="an-input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <p className="an-pub__warn">
          <ExclamationTriangleIcon aria-hidden="true" />
          {local
            ? "Sharing needs the backend, which isn't live yet. Links you make now open only in this browser, for people signed in to this workspace."
            : "Anyone with the link can read it without signing in. It shows live totals, never individual contacts."}
        </p>
        {links.data && links.data.length > 0 ? (
          <ul className="an-pub__links" aria-label="Live links">
            {links.data.map((l) => (
              <li key={l.token}>
                <code>{l.url}</code>
                {typeof l.views === "number" ? (
                  <span className="text-xs text-muted-foreground">
                    {l.views.toLocaleString()}{" "}
                    {l.views === 1 ? "view" : "views"}
                  </span>
                ) : null}
                <button type="button" onClick={() => copy(l.url)}>
                  Copy
                </button>
                <button
                  type="button"
                  onClick={() =>
                    revoke.mutate(l.token, {
                      onSuccess: () =>
                        toast.success(
                          "Link turned off. It stops working at once"
                        ),
                    })
                  }
                >
                  Turn off
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Done
          </Button>
          <Button
            disabled={publish.isPending || nothing}
            title={nothing ? "Add a chart first" : undefined}
            onClick={() =>
              publish.mutate(
                { dashboard, title },
                {
                  onSuccess: (link) => {
                    copy(link.url);
                  },
                  onError: (e) =>
                    toast.error(
                      e instanceof Error
                        ? e.message
                        : "Couldn't create the link"
                    ),
                }
              )
            }
          >
            {publish.isPending ? "Creating…" : "Create a link"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
