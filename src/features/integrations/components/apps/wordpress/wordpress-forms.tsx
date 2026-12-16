"use client";

import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { formatRelativeTime } from "@/lib/date";

import {
  type ConsentCopy,
  ConsentRoutingRow,
} from "../lead-capture/consent-routing-row";
import type {
  LeadFormBody,
  WordPressForm,
  WordPressTestSummary,
} from "@/integrations/contracts";
import { useListOptions } from "@/integrations/hooks/use-list-options";
import {
  useWordPressForms,
  useWordPressMutations,
} from "@/integrations/hooks/use-wordpress";
import { isNotDeployed } from "@/integrations/utils/connection-errors";
import { activityLine } from "@/integrations/utils/lead-routing";
import {
  wordpressErrorText,
  wordpressFormTitle,
} from "@/integrations/utils/wordpress";

const LEADS = ["submission", "submissions"] as const;
/** Rows drawn at a time. */
const FORM_STEP = 50;
/** The default rule's row id: `*`, as the backend stores it, which no form
 *  key can be (form keys are `A-Z a-z 0-9 _ . : -`). */
const DEFAULT_ID = "*";

const DEFAULT_COPY: ConsentCopy = {
  label: "Count every submission as opted in (all my forms are sign-up forms)",
  on: "Every submission records consent, unless the form has an opt-in box they left unticked.",
  off: "Someone is opted in only when they tick an opt-in box on the form. Everyone else is held as pending until they confirm.",
};

const FORM_COPY: ConsentCopy = {
  label: "Count every submission as opted in (this is a sign-up form)",
  on: "Every submission records consent, unless they leave an opt-in box unticked. Keep this on only if the form itself asks people to sign up.",
  off: "Leave off unless the form's own wording asks people to sign up, like “Join our newsletter”. While off, they're opted in only if they tick an opt-in box.",
};

/** A form a test named that has had no real submission yet: routable now,
 *  saved (and listed for real) on its first change. */
const fromTest = (t: WordPressTestSummary): WordPressForm => ({
  formKey: t.formKey,
  name: t.formName,
  leads: 0,
  lastLeadAt: null,
  listId: null,
  tags: [],
  consentMode: null,
});

function formDetail(f: WordPressForm, pending: boolean): string {
  if (pending) return "From your test, no submissions yet";
  return activityLine(f.leads, LEADS, f.lastLeadAt, formatRelativeTime);
}

export interface WordPressFormsProps {
  orgId: string | null;
  /** The last test, whose form can be routed before its first submission. */
  lastTest: WordPressTestSummary | null;
}

/** Where submissions go: a default for every form, then per form a list
 *  and tags added on top, each with its consent switch. */
export function WordPressForms({ orgId, lastTest }: WordPressFormsProps) {
  const query = useWordPressForms(orgId, true);
  const { saveDefault, saveForm } = useWordPressMutations(orgId);
  const lists = useListOptions(orgId);
  const [shown, setShown] = useState(FORM_STEP);
  const { mutate: putDefault } = saveDefault;
  const { mutate: putForm } = saveForm;
  const onSave = useCallback(
    (id: string, body: LeadFormBody) => {
      const onError = (e: Error) => toast.error(wordpressErrorText(e));
      if (id === DEFAULT_ID) putDefault(body, { onError });
      else putForm({ formKey: id, body }, { onError });
    },
    [putDefault, putForm]
  );

  const forms = query.data?.forms;
  const pending = useMemo(
    () =>
      lastTest && forms && !forms.some((f) => f.formKey === lastTest.formKey)
        ? fromTest(lastTest)
        : null,
    [lastTest, forms]
  );

  if (query.isLoading) return <Skeleton className="h-32 w-full rounded-xl" />;
  if (query.error) {
    return isNotDeployed(query.error) ? null : (
      <p className="text-xs text-destructive" role="alert">
        {wordpressErrorText(query.error)}
      </p>
    );
  }
  const view = query.data;
  if (!view) return null;
  const rows = pending ? [...view.forms, pending] : view.forms;
  const fallback = view.default.consentMode;

  return (
    <section aria-label="Where submissions go" className="flex flex-col gap-2">
      <div>
        <h3 className="text-sm font-medium text-foreground">
          Where submissions go
        </h3>
        <p className="text-xs text-muted-foreground">
          Every submission gets the default list and tags. A form&apos;s list
          and tags are added to the default, not used instead of it.
        </p>
      </div>
      <ul className="overflow-hidden rounded-xl border border-line-subtle bg-card">
        <ConsentRoutingRow
          id={DEFAULT_ID}
          title="Every form"
          detail="Default"
          rule={view.default}
          lists={lists}
          onSave={onSave}
          copy={DEFAULT_COPY}
        />
        {rows.slice(0, shown).map((f) => (
          <ConsentRoutingRow
            key={f.formKey}
            id={f.formKey}
            title={wordpressFormTitle(f)}
            detail={formDetail(f, f === pending)}
            rule={f}
            fallback={fallback}
            lists={lists}
            onSave={onSave}
            copy={FORM_COPY}
          />
        ))}
      </ul>
      {rows.length > shown ? (
        <Button
          size="sm"
          variant="ghost"
          className="self-start"
          onClick={() => setShown((n) => n + FORM_STEP)}
        >
          Show more forms ({rows.length - shown} left)
        </Button>
      ) : null}
      {rows.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          Each form shows here after its first submission, or after a test, so
          you can add to the default per form.
        </p>
      ) : null}
    </section>
  );
}
