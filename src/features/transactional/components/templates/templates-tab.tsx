"use client";

import { Search01Icon } from "@hugeicons/core-free-icons";
import { useEffect, useMemo, useState } from "react";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

import { Notice } from "../shell/notice";
import { useTransactionalPage } from "../shell/transactional-context";
import { LayoutsCard } from "./layouts-card";
import { gridFor, HEAD, TemplateRow } from "./template-row";
import { toEmailFailure } from "@/transactional/emails.service";
import { useTransactionalCapabilities } from "@/transactional/hooks/use-capabilities";
import { useTemplateList } from "@/transactional/hooks/use-templates";
import { useTriggers } from "@/transactional/hooks/use-triggers";
import { templateColumns } from "@/transactional/utils/template-table";
import { templateErrorCopy } from "@/transactional/utils/templates";

/**
 * Templates (2.7 demo): every template with its notice class, format, what
 * sends it, its live version and last month's sends, then the layouts card.
 * Searched on the server by name and alias; a row opens the editor. "New
 * template" is in the page header.
 */
export function TemplatesTab() {
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const { openCreate } = useTransactionalPage();
  const capabilities = useTransactionalCapabilities();
  const triggersAvailable = capabilities.triggers === "available";
  const triggersQuery = useTriggers(triggersAvailable);
  const triggers = triggersAvailable ? (triggersQuery.data ?? null) : null;
  useEffect(() => {
    const t = window.setTimeout(() => setQ(search.trim()), 300);
    return () => window.clearTimeout(t);
  }, [search]);

  const query = useTemplateList(q);
  const rows = useMemo(
    () =>
      (query.data?.pages.flatMap((p) => p.data) ?? []).filter(
        (t) => !t.archived_at
      ),
    [query.data]
  );
  const columns = useMemo(() => templateColumns(rows), [rows]);
  const grid = useMemo(
    () => ({ gridTemplateColumns: gridFor(columns) }),
    [columns]
  );

  let body: React.ReactNode;
  if (!query.organizationId) {
    body = <Notice>Choose a workspace to see its templates.</Notice>;
  } else if (query.isPending) {
    body = (
      <div className="flex flex-col gap-2" aria-hidden="true">
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-14 w-full rounded-xl" />
      </div>
    );
  } else if (query.isError) {
    const failure = toEmailFailure(query.error);
    const copy = templateErrorCopy(failure);
    body = (
      <Notice
        title={copy.title}
        action={
          failure?.status === 403 || failure?.status === 401 ? null : (
            <Button variant="outline" size="sm" onClick={() => query.refetch()}>
              Retry
            </Button>
          )
        }
      >
        {copy.body}
      </Notice>
    );
  } else if (rows.length === 0) {
    body = q ? (
      <Notice title={`No templates match "${q}"`}>
        Search looks at names and aliases.
      </Notice>
    ) : (
      <Notice
        title="No transactional emails yet"
        action={
          <Button size="sm" onClick={openCreate}>
            New template
          </Button>
        }
      >
        Make a template, publish it, then send it from your app by API or SMTP.
        No marketing consent is needed for a neutral notice about someone&apos;s
        own account.
      </Notice>
    );
  } else {
    body = (
      <div className="overflow-x-auto rounded-xl border border-line-subtle bg-card">
        <div className="min-w-[760px]">
          <div className={HEAD} style={grid}>
            <span>Template</span>
            {columns.notice ? <span>Notice</span> : null}
            {columns.format ? <span>Format</span> : null}
            <span>Sent by</span>
            <span>Version</span>
            {columns.sent ? (
              <span
                className="text-right"
                title="Live emails that went out in the last 30 days"
              >
                Sent · 30 days
              </span>
            ) : null}
            <span className="sr-only">Open</span>
          </div>
          <ul className="[&>li:last-child>a]:border-0">
            {rows.map((t) => (
              <li key={t.id}>
                <TemplateRow
                  t={t}
                  columns={columns}
                  grid={grid}
                  triggers={triggers}
                />
              </li>
            ))}
          </ul>
          {query.hasNextPage ? (
            <div className="flex justify-center border-t border-line-subtle p-3">
              <Button
                variant="outline"
                size="sm"
                disabled={query.isFetchingNextPage}
                onClick={() => query.fetchNextPage()}
              >
                {query.isFetchingNextPage ? "Loading…" : "Load more"}
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 pb-6">
      <div className="relative max-w-sm shrink-0">
        <Icon
          icon={Search01Icon}
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-tertiary"
        />
        <Input
          aria-label="Search templates"
          className="pl-9"
          placeholder="Search by name or alias"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {body}
      <LayoutsCard available={capabilities.layouts} />
    </div>
  );
}
