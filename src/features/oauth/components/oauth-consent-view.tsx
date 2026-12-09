"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

import { describeDestination } from "../destination";
import {
  answerConsent,
  getClient,
  type OAuthClientInfo,
} from "../oauth.service";
import { defaultSelected, describeScopes, IDENTITY_SCOPES } from "../scopes";
import { currentOAuthQuery, OAuthShell, OAuthSpinner } from "./oauth-shell";

/**
 * Step 3: what the app may do in the chosen workspace. Read access is ticked
 * by default; create/edit and send are opt-in, and send says plainly that it
 * reaches real people. The member can narrow what the app asked for, never
 * widen it.
 */
export function OAuthConsentView() {
  const params = useSearchParams();
  const clientId = params?.get("client_id") ?? "";
  const requested = useMemo(
    () => (params?.get("scope") ?? "").split(/\s+/).filter(Boolean),
    [params]
  );
  const views = useMemo(() => describeScopes(requested), [requested]);
  const destination = useMemo(
    () => describeDestination(params?.get("redirect_uri")),
    [params]
  );
  const [selected, setSelected] = useState<Set<string>>(() =>
    defaultSelected(views)
  );
  const [client, setClient] = useState<OAuthClientInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!clientId) return;
    getClient(clientId)
      .then(setClient)
      .catch(() => setClient({ name: "An app" }));
  }, [clientId]);

  const toggle = (scope: string, on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(scope);
      else next.delete(scope);
      return next;
    });

  const answer = async (accept: boolean) => {
    setBusy(true);
    setError(null);
    try {
      const identity = requested.filter((s) => IDENTITY_SCOPES.has(s));
      window.location.assign(
        await answerConsent(
          accept,
          [...identity, ...selected],
          currentOAuthQuery()
        )
      );
    } catch {
      setBusy(false);
      setError(
        "That didn't work. The request may have expired: start connecting the app again."
      );
    }
  };

  if (!clientId) {
    return (
      <OAuthShell
        title="This link is incomplete"
        subtitle="Start connecting the app again from the app itself."
      />
    );
  }
  if (!client) return <OAuthSpinner label="Loading…" />;

  return (
    <OAuthShell
      title={`Allow ${client.name} to use OnchainSuite?`}
      subtitle="It will act as you, in the workspace you chose, with only the access you tick below."
    >
      {client.icon ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={client.icon}
          alt=""
          className="mt-4 h-10 w-10 rounded-md border border-border"
        />
      ) : null}
      {destination ? (
        <p className="mt-4 text-sm text-muted-foreground">
          Access goes to{" "}
          <span className="font-medium text-foreground">
            {destination.label}
          </span>
          .
        </p>
      ) : null}
      {destination?.kind === "unknown" ? (
        <p className="mt-2 rounded-md border border-warning/40 bg-warning/10 p-3 text-sm text-foreground">
          OnchainSuite has not verified this app, and its name is whatever it
          chose. Allow it only if you started connecting it yourself and you
          recognise {destination.label}.
        </p>
      ) : null}
      <ul className="mt-6 space-y-3">
        {views.map((v) => (
          <li key={v.scope} className="flex items-start gap-3">
            <Checkbox
              id={v.scope}
              checked={selected.has(v.scope)}
              onCheckedChange={(on) => toggle(v.scope, on === true)}
              disabled={busy}
            />
            <label htmlFor={v.scope} className="text-sm leading-tight">
              <span
                className={
                  v.level === "send"
                    ? "font-medium text-error"
                    : "font-medium text-foreground"
                }
              >
                {v.label}
              </span>
              <span className="block text-xs text-muted-foreground">
                {v.detail}
              </span>
            </label>
          </li>
        ))}
      </ul>
      {views.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          This app asked only to know who you are.
        </p>
      ) : null}
      {error ? <p className="mt-4 text-sm text-error">{error}</p> : null}
      <div className="mt-8 flex gap-3">
        <Button
          variant="outline"
          className="flex-1"
          disabled={busy}
          onClick={() => answer(false)}
        >
          Deny
        </Button>
        <Button
          className="flex-1"
          disabled={busy || (views.length > 0 && selected.size === 0)}
          onClick={() => answer(true)}
        >
          {busy ? "Saving…" : "Allow"}
        </Button>
      </div>
    </OAuthShell>
  );
}
