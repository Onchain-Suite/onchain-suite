"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { CopyButton } from "@/components/common/copy-button";
import { NumberedStep } from "@/components/common/numbered-steps";
import { Skeleton } from "@/components/ui/skeleton";

import {
  ConnectionForm,
  type ConnectionFormProps,
} from "../connect/connection-form";
import { connectionsQueries } from "@/integrations/connections.queries";
import { ga4WorkspaceDef } from "@/integrations/utils/ga4";

const SWITCH =
  "self-start text-xs font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline";

/**
 * Connect GA4. Where the server gives the workspace its own Google service
 * account, the person adds that address to the property and types the
 * property ID: no Google Cloud project, no key file. Their own key stays one
 * click away. Where it does not (or the route is not deployed), this is the
 * key-file form it always was, with the server's reason when it gave one.
 */
export function Ga4ConnectForm(props: ConnectionFormProps) {
  const { def, orgId } = props;
  const account = useQuery({
    ...connectionsQueries.ga4ServiceAccount(orgId),
    enabled: Boolean(orgId),
  });
  const [ownKey, setOwnKey] = useState(false);
  const workspaceDef = useMemo(() => ga4WorkspaceDef(def), [def]);

  if (account.isLoading) return <Skeleton className="h-28 w-full rounded-xl" />;

  const email = account.data?.available ? account.data.email : null;

  if (!email) {
    const reason = account.data?.reason;
    return (
      <div className="flex flex-col gap-3">
        {reason ? (
          <p className="text-xs text-muted-foreground">{reason}</p>
        ) : null}
        <ConnectionForm {...props} />
      </div>
    );
  }

  if (ownKey) {
    return (
      <div className="flex flex-col gap-3">
        <ConnectionForm {...props} />
        <button
          type="button"
          className={SWITCH}
          onClick={() => setOwnKey(false)}
        >
          Use the workspace&apos;s account instead
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <ol className="flex flex-col gap-4">
        <NumberedStep n={1}>
          <p>
            In GA4 Admin → Property access management, add this email as a
            Viewer:
          </p>
          <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2">
            <code className="min-w-0 truncate font-mono text-[13px] text-foreground">
              {email}
            </code>
            <CopyButton value={email} label="Copy the GA4 viewer email" />
          </div>
        </NumberedStep>
        <NumberedStep n={2}>
          <p>Send the signed-in wallet as a user-scoped custom dimension.</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Register it in GA4 Admin → Custom definitions. We read
            customUser:wallet_address unless you name another one below.
          </p>
        </NumberedStep>
        <NumberedStep n={3}>
          <p className="mb-2">Enter the property ID.</p>
          <ConnectionForm {...props} def={workspaceDef} />
        </NumberedStep>
      </ol>
      <button type="button" className={SWITCH} onClick={() => setOwnKey(true)}>
        Use your own service account instead
      </button>
    </div>
  );
}
