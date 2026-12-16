"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { MetaFormRow } from "./meta-form-row";
import type { LeadRoutingBody } from "@/integrations/contracts";
import { useListOptions } from "@/integrations/hooks/use-list-options";
import {
  useMetaForms,
  useMetaLeadAdsMutations,
} from "@/integrations/hooks/use-meta-lead-ads";
import { isNotDeployed } from "@/integrations/utils/connection-errors";
import {
  metaErrorText,
  needsMetaReconnect,
} from "@/integrations/utils/meta-lead-ads";

/** Rows drawn at a time. */
const FORM_STEP = 50;

export interface MetaFormsTableProps {
  orgId: string | null;
}

/** Each lead form on the Pages switched on, and the list and tags its
 *  leads get. A form can be routed before its first lead. */
export function MetaFormsTable({ orgId }: MetaFormsTableProps) {
  const query = useMetaForms(orgId, true);
  const { saveForm } = useMetaLeadAdsMutations(orgId);
  const lists = useListOptions(orgId);
  const [shown, setShown] = useState(FORM_STEP);
  const { mutate } = saveForm;
  const onSave = useCallback(
    (formId: string, body: LeadRoutingBody) =>
      mutate(
        { formId, body },
        { onError: (e) => toast.error(metaErrorText(e)) }
      ),
    [mutate]
  );
  // Off sends null, the server's default (`checkbox`), rather than pinning
  // the mode, so the form follows the default if it ever changes.
  const onConsentChange = useCallback(
    (formId: string, rule: LeadRoutingBody, everyLead: boolean) =>
      mutate(
        {
          formId,
          body: {
            listId: rule.listId,
            tags: rule.tags,
            consentMode: everyLead ? "every_submission" : null,
          },
        },
        {
          onSuccess: () =>
            toast.success(
              everyLead
                ? "Every lead from this form now counts as opted in"
                : "Leads from this form are opted in only when they tick a marketing box"
            ),
          onError: (e) => toast.error(metaErrorText(e)),
        }
      ),
    [mutate]
  );

  let body;
  if (query.isLoading) {
    body = <Skeleton className="h-24 w-full rounded-xl" />;
  } else if (needsMetaReconnect(query.error)) {
    body = (
      <p className="text-xs text-muted-foreground">
        Reconnect with Facebook to see and route your lead forms.
      </p>
    );
  } else if (query.error) {
    body = isNotDeployed(query.error) ? null : (
      <p className="text-xs text-destructive" role="alert">
        {metaErrorText(query.error)}
      </p>
    );
  } else {
    const { forms, pagesUnavailable } = query.data ?? {
      forms: [],
      pagesUnavailable: [],
    };
    body = (
      <>
        {forms.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Forms show here once a Page you switched on has a lead form.
          </p>
        ) : (
          <ul className="overflow-hidden rounded-xl border border-line-subtle bg-card">
            {forms.slice(0, shown).map((f) => (
              <MetaFormRow
                key={f.formId}
                form={f}
                lists={lists}
                onSave={onSave}
                onConsentChange={onConsentChange}
              />
            ))}
          </ul>
        )}
        {forms.length > shown ? (
          <Button
            size="sm"
            variant="ghost"
            className="self-start"
            onClick={() => setShown((n) => n + FORM_STEP)}
          >
            Show more forms ({forms.length - shown} left)
          </Button>
        ) : null}
        {pagesUnavailable.length > 0 ? (
          <p className="text-xs text-muted-foreground">
            Meta didn&apos;t list the forms of{" "}
            {pagesUnavailable.length === 1
              ? "one Page"
              : `${pagesUnavailable.length} Pages`}{" "}
            just now. Their forms show here after their next lead.
          </p>
        ) : null}
      </>
    );
  }

  return (
    <section aria-label="Lead forms" className="flex flex-col gap-2">
      <div>
        <h3 className="text-sm font-medium text-foreground">Lead forms</h3>
        <p className="text-xs text-muted-foreground">
          Choose the list and tags each form&apos;s leads get. Changes apply to
          new leads.
        </p>
      </div>
      {body}
    </section>
  );
}
