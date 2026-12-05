"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

import { Notice } from "../shell/notice";
import type { EmailSettings } from "@/features/transactional/contracts/settings";
import { toEmailFailure } from "@/features/transactional/emails.service";
import {
  useEmailSettings,
  useUpdateEmailSettings,
} from "@/features/transactional/hooks/use-email-settings";
import { emailErrorCopy } from "@/features/transactional/utils/email-log";
import {
  parseRetentionForm,
  RETENTION_LIMITS,
  type RetentionField,
  settingsPatch,
} from "@/features/transactional/utils/settings";

const FIELDS: { field: RetentionField; label: string; help: string }[] = [
  {
    field: "body_retention_days",
    label: "Keep email bodies for",
    help: "Subject, HTML, text and attachments, sealed at rest. After this the log keeps who, when and what happened, but not the content. One-time code bodies always go after 24 hours.",
  },
  {
    field: "log_retention_days",
    label: "Keep the log for",
    help: "The email rows and their delivery events. After this they are deleted.",
  },
];

type Inputs = Record<RetentionField, string>;

const toInputs = (s: EmailSettings): Inputs => ({
  body_retention_days: String(s.body_retention_days),
  log_retention_days: String(s.log_retention_days),
});

/**
 * Retention: how long sent content and the log are kept. The hourly purge
 * job does the deleting; shortening a value applies from its next run.
 */
export function RetentionCard() {
  const query = useEmailSettings();
  const update = useUpdateEmailSettings();
  const [inputs, setInputs] = useState<Inputs | null>(null);

  useEffect(() => {
    if (query.data) setInputs(toInputs(query.data));
  }, [query.data]);

  if (query.isPending) {
    return <Skeleton className="h-48 w-full rounded-xl" />;
  }
  if (query.isError || !query.data || !inputs) {
    const copy = emailErrorCopy(toEmailFailure(query.error));
    return (
      <Notice
        title="Couldn't load retention settings"
        action={
          <Button variant="outline" size="sm" onClick={() => query.refetch()}>
            Retry
          </Button>
        }
      >
        {copy.body}
      </Notice>
    );
  }

  const saved = query.data;
  const form = parseRetentionForm(inputs);
  const patch = form.ok ? settingsPatch(saved, form.settings) : {};
  const dirty = Object.keys(patch).length > 0;
  const errors = form.ok ? {} : form.errors;

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (form.ok && dirty) update.mutate(patch);
      }}
    >
      {FIELDS.map(({ field, label, help }) => {
        const { min, max } = RETENTION_LIMITS[field];
        const error = errors[field];
        return (
          <div key={field} className="flex flex-col gap-1.5">
            <Label htmlFor={`ret-${field}`}>{label}</Label>
            <div className="flex items-center gap-2">
              <Input
                id={`ret-${field}`}
                inputMode="numeric"
                className="w-28 font-mono"
                value={inputs[field]}
                aria-invalid={Boolean(error)}
                onChange={(e) =>
                  setInputs((prev) =>
                    prev ? { ...prev, [field]: e.target.value } : prev
                  )
                }
              />
              <span className="text-[13px] text-ink-secondary">
                days ({min}-{max})
              </span>
            </div>
            {error ? (
              <p className="text-[12px] text-error" role="alert">
                {error}
              </p>
            ) : (
              <p className="text-[12px] leading-relaxed text-ink-tertiary">
                {help}
              </p>
            )}
          </div>
        );
      })}
      <div className="flex items-center gap-2">
        <Button
          type="submit"
          size="sm"
          disabled={!form.ok || !dirty || update.isPending}
        >
          {update.isPending ? "Saving…" : "Save retention"}
        </Button>
        {dirty ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setInputs(toInputs(saved))}
          >
            Reset
          </Button>
        ) : null}
      </div>
    </form>
  );
}
