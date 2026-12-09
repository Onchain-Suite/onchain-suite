"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { useTransactionalPage } from "../shell/transactional-context";
import { EmailDetailSheet } from "./email-detail-sheet";
import { EmailLogFilters } from "./email-log-filters";
import { EmailLogTable } from "./email-log-table";
import type { EmailSummary } from "@/transactional/contracts";
import { toEmailFailure } from "@/transactional/emails.service";
import { useTransactionalCapabilities } from "@/transactional/hooks/use-capabilities";
import { useEmailLog } from "@/transactional/hooks/use-email-log";
import { useTemplateList } from "@/transactional/hooks/use-templates";
import {
  emailErrorCopy,
  type EmailLogFilterInput,
  EMPTY_FILTERS,
  hasFilters,
  toListFilters,
} from "@/transactional/utils/email-log";
import { emailsToCsv } from "@/transactional/utils/email-origin";
import { API_KEYS_HREF } from "@/transactional/utils/routes";

/** Saves the CSV in the browser; nothing leaves it. */
function download(csv: string, mode: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `transactional-${mode}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

const BOX =
  "rounded-xl border border-dashed border-border px-6 py-10 text-center text-[13px] leading-relaxed text-ink-secondary";

/**
 * Message log (2.7): every transactional email, newest first, for the page's
 * Live or Test mode. Filters narrow on the server; "Load more" follows the
 * cursor. A row opens the email, where a scheduled send can be moved or
 * canceled. Export saves the rows loaded so far.
 */
export function EmailLogTab() {
  const { mode } = useTransactionalPage();
  const capabilities = useTransactionalCapabilities();
  const [input, setInput] = useState<EmailLogFilterInput>(EMPTY_FILTERS);
  const [openId, setOpenId] = useState<string | null>(null);
  const filters = useMemo(
    () => ({ ...toListFilters(input), environment: mode }),
    [input, mode]
  );
  const templates = useTemplateList("");
  const templateRows = useMemo(
    () =>
      (templates.data?.pages.flatMap((p) => p.data) ?? []).map((t) => ({
        id: t.id,
        name: t.name,
      })),
    [templates.data]
  );
  const names = useMemo(
    () => new Map(templateRows.map((t) => [t.id, t.name])),
    [templateRows]
  );
  const query = useEmailLog(filters);
  const filtered = hasFilters(input);

  const emails = useMemo<EmailSummary[]>(
    () => query.data?.pages.flatMap((p) => p.data) ?? [],
    [query.data]
  );
  const onOpen = useCallback((id: string) => setOpenId(id), []);
  const onClose = useCallback(() => setOpenId(null), []);
  const failure = query.isError ? toEmailFailure(query.error) : null;
  const errorCopy = query.isError ? emailErrorCopy(failure) : null;

  let body: React.ReactNode;
  if (!query.organizationId) {
    body = <div className={BOX}>Choose a workspace to see its emails.</div>;
  } else if (query.isPending) {
    body = (
      <div className="flex flex-col gap-2" aria-hidden="true">
        <Skeleton className="h-11 w-full rounded-xl" />
        <Skeleton className="h-11 w-full rounded-xl" />
        <Skeleton className="h-11 w-full rounded-xl" />
      </div>
    );
  } else if (errorCopy) {
    const suspended = failure?.code === "SENDING_SUSPENDED";
    body = (
      <div
        role={suspended ? "alert" : undefined}
        className={
          suspended
            ? "rounded-xl border border-line-subtle bg-error-bg px-5 py-4 text-[13px] text-error"
            : BOX
        }
      >
        <p className="font-medium">{errorCopy.title}</p>
        <p className="mt-1">{errorCopy.body}</p>
        {suspended || failure?.status === 403 ? null : (
          <Button
            className="mt-3"
            variant="outline"
            size="sm"
            onClick={() => query.refetch()}
          >
            Retry
          </Button>
        )}
      </div>
    );
  } else if (emails.length === 0) {
    body = filtered ? (
      <div className={BOX}>
        <p>No emails match these filters.</p>
        <Button
          className="mt-3"
          variant="outline"
          size="sm"
          onClick={() => setInput(EMPTY_FILTERS)}
        >
          Clear filters
        </Button>
      </div>
    ) : (
      <div className={BOX}>
        <p className="font-medium text-foreground">
          No emails sent through the API yet
        </p>
        <p className="mt-1">
          <Link
            href={API_KEYS_HREF}
            className="text-link hover:text-link-hover"
          >
            Create an API key
          </Link>{" "}
          and call <code className="font-mono">POST /emails</code> from your
          server. Each email, its recipients and every delivery event will show
          up here.{" "}
          {mode === "live"
            ? "Sends made with a test key are under Test."
            : "Test sends are the ones made with an sk_test_ key or simulated."}
        </p>
      </div>
    );
  } else {
    body = (
      <EmailLogTable
        emails={emails}
        names={names}
        onOpen={onOpen}
        footer={
          query.hasNextPage ? (
            <div className="flex justify-center border-t border-line-subtle p-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={query.isFetchingNextPage}
                onClick={() => query.fetchNextPage()}
              >
                {query.isFetchingNextPage ? "Loading…" : "Load more"}
              </Button>
            </div>
          ) : null
        }
      />
    );
  }

  return (
    <section className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 flex-wrap items-end justify-between gap-2.5">
        <EmailLogFilters
          value={input}
          onChange={setInput}
          templates={
            capabilities.templateFilter === "available" ? templateRows : null
          }
        />
        <Button
          variant="outline"
          size="sm"
          className="mb-3"
          disabled={!emails.length}
          onClick={() => download(emailsToCsv(emails, names), mode)}
        >
          Export CSV
        </Button>
      </div>
      {body}
      <EmailDetailSheet emailId={openId} onClose={onClose} />
    </section>
  );
}
