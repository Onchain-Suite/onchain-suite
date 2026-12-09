"use client";

import { Alert02Icon } from "@hugeicons/core-free-icons";
import { useState } from "react";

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
import { useAnalyticsView } from "@/analytics/hooks/use-analytics-view";
import { usePublishLinks } from "@/analytics/hooks/use-publish-links";
import { useDashboardDialogs } from "@/analytics/stores/dashboard-dialogs.store";
import { publishSummary } from "@/analytics/utils/publish";

const ExclamationTriangleIcon = hugeicon(
  Alert02Icon,
  "ExclamationTriangleIcon"
);

/** Publish a read-only link to the open dashboard, and turn links off. */
export function PublishDialog() {
  const { dashboard } = useAnalyticsView();
  const open = useDashboardDialogs((s) => s.publishing);
  const setPublishing = useDashboardDialogs((s) => s.setPublishing);
  if (!dashboard) return null;
  return (
    <Dialog open={open} onOpenChange={setPublishing}>
      <DialogContent className="sm:max-w-lg">
        {/* Content mounts on open: the name starts from the dashboard's. */}
        <PublishForm dashboard={dashboard} />
      </DialogContent>
    </Dialog>
  );
}

interface PublishFormProps {
  dashboard: Dashboard;
}

function PublishForm({ dashboard }: PublishFormProps) {
  const [title, setTitle] = useState(dashboard.name);
  const setPublishing = useDashboardDialogs((s) => s.setPublishing);
  const { links, local, creating, create, copy, turnOff } =
    usePublishLinks(dashboard);
  const { what, nothing } = publishSummary(dashboard);

  return (
    <>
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
      {links.length > 0 ? (
        <ul className="an-pub__links" aria-label="Live links">
          {links.map((l) => (
            <li key={l.token}>
              <code>{l.url}</code>
              {typeof l.views === "number" ? (
                <span className="text-xs text-muted-foreground">
                  {l.views.toLocaleString()} {l.views === 1 ? "view" : "views"}
                </span>
              ) : null}
              <button type="button" onClick={() => copy(l.url)}>
                Copy
              </button>
              <button type="button" onClick={() => turnOff(l.token)}>
                Turn off
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <DialogFooter>
        <Button variant="outline" onClick={() => setPublishing(false)}>
          Done
        </Button>
        <Button
          disabled={creating || nothing}
          title={nothing ? "Add a chart first" : undefined}
          onClick={() => create(title)}
        >
          {creating ? "Creating…" : "Create a link"}
        </Button>
      </DialogFooter>
    </>
  );
}
