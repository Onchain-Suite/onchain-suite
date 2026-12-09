"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";

import {
  chooseWorkspace,
  listWorkspaces,
  type Workspace,
} from "../oauth.service";
import { currentOAuthQuery, OAuthShell, OAuthSpinner } from "./oauth-shell";

/**
 * Step 2 of connecting an app: the member picks the ONE workspace it may act
 * in. Access is granted per workspace; connecting another means doing this
 * again.
 */
export function OAuthWorkspaceView() {
  const [workspaces, setWorkspaces] = useState<Workspace[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listWorkspaces()
      .then(setWorkspaces)
      .catch(() => setError("We couldn't load your workspaces."));
  }, []);

  const pick = async (id: string) => {
    setBusy(id);
    setError(null);
    try {
      window.location.assign(await chooseWorkspace(id, currentOAuthQuery()));
    } catch {
      setBusy(null);
      setError(
        "That didn't work. The request may have expired: start connecting the app again."
      );
    }
  };

  if (!workspaces && !error)
    return <OAuthSpinner label="Loading workspaces…" />;

  return (
    <OAuthShell
      title="Choose a workspace"
      subtitle="The app will only see and change this workspace. You can disconnect it at any time."
    >
      {error ? <p className="mt-4 text-sm text-error">{error}</p> : null}
      {workspaces && workspaces.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          You are not a member of any workspace yet. Create one in the dashboard
          first.
        </p>
      ) : null}
      <ul className="mt-6 space-y-2">
        {(workspaces ?? []).map((w) => (
          <li key={w.id}>
            <Button
              variant="outline"
              className="w-full justify-between"
              disabled={busy !== null}
              onClick={() => pick(w.id)}
            >
              <span className="truncate">{w.name}</span>
              <span className="text-xs text-muted-foreground">
                {busy === w.id ? "Continuing…" : (w.role ?? "").toLowerCase()}
              </span>
            </Button>
          </li>
        ))}
      </ul>
    </OAuthShell>
  );
}
