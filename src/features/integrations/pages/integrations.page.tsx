"use client";

import {
  ArrowDataTransferHorizontalIcon,
  Database01Icon,
  FlashIcon,
  SentIcon,
  SourceCodeIcon,
  WebhookIcon,
} from "@hugeicons/core-free-icons";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { PageHeader } from "@/components/page/page-header";
import { type PillTab, pillTabId, PillTabs } from "@/components/page/pill-tabs";

import { cn } from "@/lib/utils";

import { ApiTab } from "../components/developer/api-tab";
import { WebhooksPanel } from "../components/developer/webhooks-panel";
import { EventsTab } from "../components/events-tab";
import { IntegrationsAnswerLine } from "../components/integrations-answer-line";
import { MigrateList } from "../components/migrate/migrate-list";
import { SourceDirectory } from "../components/sources/source-directory";
import { connectionsKeys } from "../connections.queries";
import { CONNECTORS } from "../data/connectors";
import { appRecipeFor } from "../data/recipes/app-recipes";
import { appIdForConnector } from "../data/recipes/lead-capture-recipes";
import { useConnectDeepLink } from "../hooks/use-connect-deep-link";
import { useOauthReturn } from "../hooks/use-oauth-return";
import { useSourceDeepLink } from "../hooks/use-source-deep-link";
import {
  DEFAULT_TAB,
  type IntegrationsTabId as TabId,
  legacyTabRedirect,
  tabFromParam,
} from "../utils/integrations-tab";
import type { OauthReturn } from "../utils/oauth-return";
import { ChannelsTab } from "@/channels/client";

/**
 * Integrations (2.7): every connection to something outside, sources in and
 * channels out, on one screen with six tabs. The apps (Slack, Canva, Figma,
 * Google Lead Ads) are categories in Sources since 2026-12-15, and an old
 * `?tab=apps` link lands there. The header and the tabs stay put and each tab
 * moves inside the space under them, so the page fits the window: Sources,
 * Events, Migrate, Webhooks and API lay out their own scrolling boxes, and
 * Channels scrolls as one. Below md the page scrolls as usual. Email logs
 * moved to Transactional; the route redirects `?tab=emails` there.
 */

const TABS: PillTab<TabId>[] = [
  { key: "sources", label: "Sources", icon: Database01Icon },
  { key: "events", label: "Events", icon: FlashIcon },
  { key: "migrate", label: "Migrate", icon: ArrowDataTransferHorizontalIcon },
  { key: "channels", label: "Channels", icon: SentIcon },
  { key: "webhooks", label: "Webhooks", icon: WebhookIcon },
  { key: "api", label: "API", icon: SourceCodeIcon },
];

/** Tabs that lay out their own scrolling boxes inside the panel. */
const SELF_SCROLLING = new Set<TabId>([
  "sources",
  "events",
  "migrate",
  "webhooks",
  "api",
]);

export default function IntegrationsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // An old id (`apps`) reads as the tab its content moved to.
  const tabFromUrl = tabFromParam(searchParams?.get("tab") ?? null);
  const searchParamsString = searchParams?.toString() ?? "";
  // `?connect=<id>` from an app store or the support page: open that tool's
  // dialog on its tab. Opening only; Connect stays the person's click.
  const connectLink = useConnectDeepLink();

  // Read from the address on the first render too, so a deep link to Channels
  // never paints Sources (and fires its reads) first.
  const [activeTab, setActiveTab] = useState<TabId>(
    () => connectLink?.tab ?? tabFromUrl ?? DEFAULT_TAB
  );

  // The tab is in the address, so "Verify a sending domain" can link straight
  // to Channels and a reload keeps you where you were.
  useEffect(() => {
    if (tabFromUrl) setActiveTab(tabFromUrl);
  }, [tabFromUrl]);
  // `?tab=apps` from a vendor listing or the support page: say Sources in
  // the address too, once `connect` and any OAuth return have been read.
  useEffect(() => {
    const next = legacyTabRedirect(searchParamsString);
    if (next) router.replace(`/integrations${next}`, { scroll: false });
  }, [router, searchParamsString]);
  // What the link opens, until the person moves to another tab (so coming
  // back does not open it again). After the address effect, so a `tab` that
  // does not hold the id loses.
  const [opening, setOpening] = useState(connectLink);
  useEffect(() => {
    if (!connectLink) return;
    setOpening(connectLink);
    setActiveTab(connectLink.tab);
  }, [connectLink]);

  // Back from an OAuth consent screen: say how it went, once, reopen that
  // tool's dialog (with the error inline when it failed), then drop the params
  // so a reload doesn't repeat it. Apps (Slack, Canva, Figma) reopen on
  // Sources, migrations on Migrate.
  const queryClient = useQueryClient();
  const [reopen, setReopen] = useState<OauthReturn | null>(null);
  const [reopenApp, setReopenApp] = useState<string | null>(null);
  // `?source=` (and the Sheets Google sign-in's return) reopens that source.
  const reopenSource = useSourceDeepLink();
  useOauthReturn({
    label: (id) =>
      CONNECTORS.get(id)?.label ??
      appRecipeFor(appIdForConnector(id))?.name ??
      id,
    onReturn: (outcome) => {
      // The new connection is server-side only: read it so the dialog opens
      // on "Connected" with the import ready to start.
      if (outcome.kind === "success")
        queryClient.invalidateQueries({ queryKey: connectionsKeys.all });
      // `meta_lead_ads` comes back for the `meta-lead-ads` card.
      const appId = outcome.connector
        ? appIdForConnector(outcome.connector)
        : null;
      if (appId && appRecipeFor(appId)) {
        setReopenApp(appId);
        setActiveTab("sources");
      } else setReopen(outcome);
    },
  });

  const handleTabChange = useCallback(
    (tab: TabId) => {
      setActiveTab(tab);
      setOpening(null);
      setReopenApp(null);
      const next = new URLSearchParams(searchParamsString);
      next.set("tab", tab);
      router.replace(`/integrations?${next.toString()}`, { scroll: false });
    },
    [router, searchParamsString]
  );

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col md:h-full md:min-h-0">
      <PageHeader
        className="mb-5 shrink-0"
        title="Integrations"
        description={<IntegrationsAnswerLine />}
      />

      <PillTabs
        className="mb-3.5 shrink-0"
        name="integrations"
        label="Integrations section"
        tabs={TABS}
        value={activeTab}
        onChange={handleTabChange}
      />

      <div
        role="tabpanel"
        aria-labelledby={pillTabId("integrations", activeTab)}
        className={cn(
          "flex min-h-0 flex-1 flex-col",
          !SELF_SCROLLING.has(activeTab) && "md:overflow-y-auto md:pr-1"
        )}
      >
        {activeTab === "sources" ? (
          <SourceDirectory
            reopen={reopenSource}
            reopenApp={
              reopenApp ?? (opening?.tab === "sources" ? opening.id : null)
            }
          />
        ) : null}
        {activeTab === "events" ? <EventsTab /> : null}
        {activeTab === "migrate" ? (
          <MigrateList
            reopen={reopen}
            open={opening?.tab === "migrate" ? opening.id : null}
          />
        ) : null}
        {activeTab === "channels" ? <ChannelsTab /> : null}
        {activeTab === "webhooks" ? <WebhooksPanel /> : null}
        {activeTab === "api" ? <ApiTab /> : null}
      </div>
    </div>
  );
}
