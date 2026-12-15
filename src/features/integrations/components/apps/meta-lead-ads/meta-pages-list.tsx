"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";

import { formatRelativeTime } from "@/lib/date";

import type {
  MetaLeadAdsPage,
  MetaLeadAdsStatus,
  MetaLeadAdsSubscribedPage,
} from "@/integrations/contracts";
import {
  useMetaLeadAdsMutations,
  useMetaPages,
} from "@/integrations/hooks/use-meta-lead-ads";
import { isNotDeployed } from "@/integrations/utils/connection-errors";
import { activityLine } from "@/integrations/utils/lead-routing";
import {
  metaErrorText,
  metaPageToggle,
  metaSubscriptionNote,
  needsMetaReconnect,
  parkedLeadsNote,
} from "@/integrations/utils/meta-lead-ads";

const LEADS = ["lead", "leads"] as const;
/** Rows drawn at a time; a person can manage up to 500 Pages. */
const PAGE_STEP = 50;

const pageName = (p: Pick<MetaLeadAdsPage, "pageId" | "name">) =>
  p.name ?? `Page ${p.pageId}`;

/** On first, then the ones that can be switched on, then the rest. */
const rank = (p: MetaLeadAdsPage) =>
  p.subscribed ? 0 : metaPageToggle(p).disabled ? 2 : 1;

/** What the server knows about a Page that is on here: its counts, Meta's
 *  live check, leads waiting to be read, and the last read failure. */
interface SubscribedPageNotesProps {
  stats: MetaLeadAdsSubscribedPage;
}

function SubscribedPageNotes({ stats }: SubscribedPageNotesProps) {
  const subscription = metaSubscriptionNote(stats.subscription);
  const parked = parkedLeadsNote(stats.parkedLeads);
  return (
    <>
      <div className="text-xs text-muted-foreground">
        {activityLine(stats.leads, LEADS, stats.lastLeadAt, formatRelativeTime)}
      </div>
      {subscription ? (
        <div className="text-xs text-warning">{subscription}</div>
      ) : null}
      {parked ? <div className="text-xs text-warning">{parked}</div> : null}
      {stats.lastError ? (
        <div className="text-xs text-warning">
          The last lead couldn&apos;t be read. Check you still have the
          Advertise task on this Page.
        </div>
      ) : null}
    </>
  );
}

interface PageRowProps {
  page: MetaLeadAdsPage;
  stats: MetaLeadAdsSubscribedPage | undefined;
  pending: boolean;
  onToggle: (page: MetaLeadAdsPage, on: boolean) => void;
}

function PageRow({ page, stats, pending, onToggle }: PageRowProps) {
  const { disabled, reason } = metaPageToggle(page);
  const name = pageName(page);
  return (
    <li className="flex items-start gap-3 border-b border-line-subtle px-3 py-3 last:border-0">
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium text-foreground">
          {name}
        </div>
        {page.subscribed && stats ? (
          <SubscribedPageNotes stats={stats} />
        ) : null}
        {reason ? (
          <div className="text-xs text-muted-foreground">{reason}</div>
        ) : null}
      </div>
      <Switch
        aria-label={`Receive leads from ${name}`}
        checked={page.subscribed}
        disabled={disabled || pending}
        onCheckedChange={(on) => onToggle(page, on)}
      />
    </li>
  );
}

export interface MetaPagesListProps {
  orgId: string | null;
  status: MetaLeadAdsStatus;
}

/**
 * Every Page the connected person manages, each with a switch to receive its
 * leads here. While a reconnect is due the list cannot be read, so the Pages
 * already on are shown with their counts and no switches.
 */
export function MetaPagesList({ orgId, status }: MetaPagesListProps) {
  const canList = !status.reconnectRequired;
  const pages = useMetaPages(orgId, canList);
  const { togglePage } = useMetaLeadAdsMutations(orgId);
  const [shown, setShown] = useState(PAGE_STEP);

  const statsById = useMemo(
    () => new Map(status.pages.map((p) => [p.pageId, p])),
    [status.pages]
  );
  const sorted = useMemo(
    () => [...(pages.data ?? [])].sort((a, b) => rank(a) - rank(b)),
    [pages.data]
  );

  const onToggle = (page: MetaLeadAdsPage, on: boolean) =>
    togglePage.mutate(
      { pageId: page.pageId, on },
      {
        onSuccess: () =>
          toast.success(
            on
              ? `Leads from ${pageName(page)} now arrive here`
              : `Stopped leads from ${pageName(page)}`
          ),
        onError: (e) => toast.error(metaErrorText(e)),
      }
    );

  let body;
  if (!canList || needsMetaReconnect(pages.error)) {
    body =
      status.pages.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          Reconnect to choose Pages.
        </p>
      ) : (
        <ul className="overflow-hidden rounded-xl border border-line-subtle bg-card">
          {status.pages.map((p) => (
            <li
              key={p.pageId}
              className="border-b border-line-subtle px-3 py-3 last:border-0"
            >
              <div className="truncate text-sm font-medium text-foreground">
                {pageName(p)}
              </div>
              <SubscribedPageNotes stats={p} />
            </li>
          ))}
        </ul>
      );
  } else if (pages.isLoading) {
    body = <Skeleton className="h-24 w-full rounded-xl" />;
  } else if (pages.error) {
    body = isNotDeployed(pages.error) ? null : (
      <p role="alert" className="text-xs text-destructive">
        {metaErrorText(pages.error)}
      </p>
    );
  } else if (sorted.length === 0) {
    body = (
      <p className="text-xs text-muted-foreground">
        This Facebook account doesn&apos;t manage any Pages. Connect with an
        account that does.
      </p>
    );
  } else {
    body = (
      <>
        <ul className="overflow-hidden rounded-xl border border-line-subtle bg-card">
          {sorted.slice(0, shown).map((p) => (
            <PageRow
              key={p.pageId}
              page={p}
              stats={statsById.get(p.pageId)}
              pending={
                togglePage.isPending &&
                togglePage.variables?.pageId === p.pageId
              }
              onToggle={onToggle}
            />
          ))}
        </ul>
        {sorted.length > shown ? (
          <Button
            size="sm"
            variant="ghost"
            className="self-start"
            onClick={() => setShown((n) => n + PAGE_STEP)}
          >
            Show more Pages ({sorted.length - shown} left)
          </Button>
        ) : null}
      </>
    );
  }

  return (
    <section aria-label="Facebook Pages" className="flex flex-col gap-2">
      <div>
        <h3 className="text-sm font-medium text-foreground">Pages</h3>
        <p className="text-xs text-muted-foreground">
          Switch on each Page whose lead forms should send leads here. A Page
          sends its leads to one workspace.
        </p>
      </div>
      {body}
    </section>
  );
}
