"use client";

import { useMemo, useState } from "react";

import { NumberedStep } from "@/components/common/numbered-steps";
import { Skeleton } from "@/components/ui/skeleton";

import {
  ConnectionForm,
  type ConnectionFormProps,
} from "../connect/connection-form";
import { Ga4AccessEmail } from "./ga4-access-email";
import { useGa4ServiceAccount } from "@/integrations/hooks/use-ga4-service-account";
import { ga4WorkspaceDef } from "@/integrations/utils/ga4";

const SWITCH =
  "self-start text-xs font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline";

/**
 * Connect GA4. Where the server gives the workspace its own Google service
 * account, the person adds that address to the property and types the
 * property ID: no Google Cloud project, no key file. The account is created
 * only when they ask for its email (opening the form must not spend one of
 * the project's capped accounts). Their own key stays one click away. Where
 * the server has no workspace accounts (or the route is not deployed), this
 * is the key-file form it always was, with the server's reason when it gave
 * one.
 */
export function Ga4ConnectForm(props: ConnectionFormProps) {
  const { def, orgId } = props;
  const { account, provision } = useGa4ServiceAccount(orgId);
  const [ownKey, setOwnKey] = useState(false);
  const workspaceDef = useMemo(() => ga4WorkspaceDef(def), [def]);

  if (account.isLoading) return <Skeleton className="h-28 w-full rounded-xl" />;

  const available = account.data?.available === true;
  const email = available ? (account.data?.email ?? null) : null;

  if (!available) {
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
            {email
              ? "In GA4 Admin → Property access management, add this email as a Viewer:"
              : "Get your workspace's access email, then add it as a Viewer in GA4 Admin → Property access management."}
          </p>
          <Ga4AccessEmail
            email={email}
            onRequest={() => provision.mutate()}
            pending={provision.isPending}
            failed={provision.isError}
          />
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
