"use client";

import {
  Add01Icon,
  DocumentCodeIcon,
  Search01Icon,
} from "@hugeicons/core-free-icons";
import Link from "next/link";
import { memo, useEffect, useMemo, useState } from "react";

import { Skeleton } from "@/components/ui/skeleton";

import { formatDateTime, formatRelativeTime } from "@/lib/date";

import type { TemplateSummary } from "../../contracts/templates";
import { toEmailFailure } from "../../emails.service";
import { useTemplateList } from "../../hooks/use-templates";
import { TRANSACTIONAL_ROUTES } from "../../utils/routes";
import { templateErrorCopy } from "../../utils/templates";
import { Notice } from "../shell/notice";
import { CreateTemplateDialog } from "./create-template-dialog";
import { ToneBadge } from "@/features/integrations/components/developer/tone-badge";
import { EventsPane } from "@/features/integrations/components/events/events-pane";
import { Icon } from "@/shared/components/common/hugeicon";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";

/* Name and alias, subject, published version, last edit. */
const COLUMNS =
  "[grid-template-columns:minmax(180px,1.4fr)_minmax(180px,2fr)_120px_140px]";
const HEAD = `sticky top-0 z-[1] grid ${COLUMNS} items-center gap-3.5 border-b border-(--border-subtle) bg-(--bg-shell) px-4 py-2.5 text-[11px] font-semibold tracking-[0.3px] text-(--text-tertiary) uppercase`;
const ROW = `grid w-full ${COLUMNS} items-center gap-3.5 border-b border-(--border-subtle) px-4 py-3 text-left text-[13px] text-(--text-secondary) transition-colors hover:bg-(--tint-hover) focus-visible:bg-(--tint-hover) focus-visible:outline-none`;

const TemplateRow = memo(function TemplateRow({ t }: { t: TemplateSummary }) {
  return (
    <Link href={TRANSACTIONAL_ROUTES.TEMPLATE(t.alias ?? t.id)} className={ROW}>
      <span className="flex min-w-0 flex-col">
        <span className="truncate font-medium text-(--text-primary)">
          {t.name}
        </span>
        <span className="truncate font-mono text-[11.5px] text-(--text-tertiary)">
          {t.alias ?? t.id}
        </span>
      </span>
      <span className="truncate">{t.subject || "(no subject)"}</span>
      <span>
        {t.latest_version ? (
          <ToneBadge tone="success" dot>
            v{t.latest_version}
          </ToneBadge>
        ) : (
          <ToneBadge tone="neutral">Draft only</ToneBadge>
        )}
      </span>
      <span title={formatDateTime(t.updated_at)}>
        {formatRelativeTime(t.updated_at)}
      </span>
    </Link>
  );
});

/**
 * Templates: the workspace's transactional templates, searched on the server
 * by name and alias. A row opens the editor; "New template" asks for a name
 * and opens it on a fresh draft.
 */
export function TemplatesTab() {
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [creating, setCreating] = useState(false);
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
        title="No templates yet"
        action={
          <Button size="sm" onClick={() => setCreating(true)}>
            New template
          </Button>
        }
      >
        A template keeps an email&apos;s copy out of your code. Publish a
        version, then send it by alias with{" "}
        <code className="font-mono">
          {'template: { id: "welcome", variables: {…} }'}
        </code>
        .
      </Notice>
    );
  } else {
    body = (
      <div className="min-h-0 flex-1 overflow-x-auto rounded-xl border border-(--border-subtle) bg-card md:overflow-y-auto">
        <div className="min-w-[680px]">
          <div className={HEAD}>
            <span>Template</span>
            <span>Subject</span>
            <span>Published</span>
            <span>Edited</span>
          </div>
          <ul className="[&>li:last-child>a]:border-0">
            {rows.map((t) => (
              <li key={t.id}>
                <TemplateRow t={t} />
              </li>
            ))}
          </ul>
          {query.hasNextPage ? (
            <div className="flex justify-center border-t border-(--border-subtle) p-3">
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
    <EventsPane
      icon={DocumentCodeIcon}
      title="Templates"
      blurb="Reusable emails with {{ variables }}. Edit the draft freely; sends use the latest published version unless they name one."
      action={
        <Button size="sm" onClick={() => setCreating(true)}>
          <Icon icon={Add01Icon} className="size-4" />
          New template
        </Button>
      }
    >
      <div className="relative mb-3 max-w-sm shrink-0">
        <Icon
          icon={Search01Icon}
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-(--text-tertiary)"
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
      <CreateTemplateDialog
        open={creating}
        onClose={() => setCreating(false)}
      />
    </EventsPane>
  );
}
