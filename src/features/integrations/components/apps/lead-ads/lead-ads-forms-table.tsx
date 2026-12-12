"use client";

import { useQuery } from "@tanstack/react-query";
import { memo, useCallback, useMemo, useState } from "react";
import { toast } from "sonner";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

import { formatRelativeTime } from "@/lib/date";

import { audienceQueries } from "@/audience";
import type { LeadAdsForm, LeadAdsFormBody } from "@/integrations/contracts";
import { useLeadAdsForms } from "@/integrations/hooks/use-lead-ads";
import { isNotDeployed } from "@/integrations/utils/connection-errors";
import { leadAdsSaveMessage, parseTags } from "@/integrations/utils/lead-ads";

const NO_LIST = "__none";

interface NamedList {
  id: string;
  name: string;
}

interface FormRowProps {
  form: LeadAdsForm;
  lists: NamedList[];
  onSave: (formId: string, body: LeadAdsFormBody) => void;
}

const FormRow = memo(function FormRow({ form, lists, onSave }: FormRowProps) {
  const [tags, setTags] = useState(form.tags.join(", "));
  // The server does not know the campaign name (always null today), so the
  // form id Google sends is the name people can match in Google Ads.
  const title = form.campaignName ?? `Form ${form.formId}`;
  const commitTags = () => {
    const next = parseTags(tags);
    if (next.join(",") !== form.tags.join(","))
      onSave(form.formId, { listId: form.listId, tags: next });
  };
  return (
    <li className="grid gap-2 border-b border-line-subtle px-3 py-3 last:border-0 sm:grid-cols-[minmax(0,1fr)_180px_180px] sm:items-center sm:gap-3">
      <div className="min-w-0">
        <div className="truncate text-sm font-medium text-foreground">
          {title}
        </div>
        <div className="text-xs text-muted-foreground">
          {form.leads.toLocaleString()} {form.leads === 1 ? "lead" : "leads"}
          {form.lastLeadAt
            ? `, last ${formatRelativeTime(form.lastLeadAt)}`
            : ""}
        </div>
      </div>
      <Select
        value={form.listId ?? NO_LIST}
        onValueChange={(v) =>
          onSave(form.formId, {
            listId: v === NO_LIST ? null : v,
            tags: form.tags,
          })
        }
      >
        <SelectTrigger
          size="sm"
          aria-label={`List for ${title}`}
          className="w-full"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NO_LIST}>No list</SelectItem>
          {lists.map((l) => (
            <SelectItem key={l.id} value={l.id}>
              {l.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Input
        aria-label={`Tags for ${title}`}
        placeholder="Tags, comma separated"
        className="h-8"
        value={tags}
        onChange={(e) => setTags(e.target.value)}
        onBlur={commitTags}
        onKeyDown={(e) => {
          if (e.key === "Enter") commitTags();
        }}
      />
    </li>
  );
});

export interface LeadAdsFormsTableProps {
  orgId: string | null;
}

/** Each lead form Google has sent from, and the list and tags its leads get. */
export function LeadAdsFormsTable({ orgId }: LeadAdsFormsTableProps) {
  const { query, save } = useLeadAdsForms(orgId, true);
  const listsQuery = useQuery(audienceQueries.segments({ limit: 100 }, orgId));
  const lists = useMemo(
    () => (listsQuery.data ?? []).map((s) => ({ id: s.id, name: s.name })),
    [listsQuery.data]
  );
  const { mutate } = save;
  const onSave = useCallback(
    (formId: string, body: LeadAdsFormBody) =>
      mutate(
        { formId, body },
        { onError: (e) => toast.error(leadAdsSaveMessage(e)) }
      ),
    [mutate]
  );

  if (query.isLoading) return <Skeleton className="h-24 w-full rounded-xl" />;
  if (query.error) {
    return isNotDeployed(query.error) ? null : (
      <p className="text-xs text-destructive" role="alert">
        {query.error.message}
      </p>
    );
  }
  const forms = query.data ?? [];

  return (
    <section aria-label="Lead forms" className="flex flex-col gap-2">
      <h3 className="text-sm font-medium text-foreground">Lead forms</h3>
      {forms.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          Forms show here after their first lead or test. Choose then which list
          each form&apos;s leads join.
        </p>
      ) : (
        <ul className="overflow-hidden rounded-xl border border-line-subtle bg-card">
          {forms.map((f) => (
            <FormRow key={f.formId} form={f} lists={lists} onSave={onSave} />
          ))}
        </ul>
      )}
    </section>
  );
}
