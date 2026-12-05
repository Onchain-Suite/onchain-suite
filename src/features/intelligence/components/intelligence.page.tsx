"use client";

import {
  ClipboardListIcon,
  Clock01Icon,
  Message01Icon,
  RefreshIcon,
  SparklesIcon as SparklesGlyph,
  Tick02Icon,
  Upload04Icon,
  UserGroupIcon as UserGroupGlyph,
} from "@hugeicons/core-free-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { cn } from "@/lib/utils";

import { useEnrichmentStatus } from "../hooks/use-enrichment-status";
import { useProtocolRefresh } from "../hooks/use-protocol-refresh";
import { intelligenceService } from "../intelligence.service";
import { enrichmentStatusText } from "../utils/enrichment-status-text";
import { toQueryHistoryItems } from "../utils/query-history";
import { QueryTab } from "./query";
import { RefreshExceedsCreditsDialog } from "./refresh-exceeds-credits-dialog";
import { SegmentsView } from "./segments/segments-view";
import { useWorkspaceMode } from "@/features/onboarding/hooks/use-workspace-mode";
import { ContractAddressNudge } from "@/features/settings/components/contract-address-nudge";
import { hugeicon } from "@/shared/components/common/hugeicon";
import { SectionEmpty } from "@/shared/components/common/section-empty";
import { PRIVATE_ROUTES } from "@/shared/config/app-routes";
import { formatCount } from "@/shared/utils/number-format";

const ArrowPathIcon = hugeicon(RefreshIcon, "ArrowPathIcon");
const ArrowUpTrayIcon = hugeicon(Upload04Icon, "ArrowUpTrayIcon");
const ChatBubbleLeftRightIcon = hugeicon(
  Message01Icon,
  "ChatBubbleLeftRightIcon"
);
const CheckIcon = hugeicon(Tick02Icon, "CheckIcon");
const ClipboardDocumentListIcon = hugeicon(
  ClipboardListIcon,
  "ClipboardDocumentListIcon"
);
const ClockIcon = hugeicon(Clock01Icon, "ClockIcon");
const SparklesIcon = hugeicon(SparklesGlyph, "SparklesIcon");
const UserGroupIcon = hugeicon(UserGroupGlyph, "UserGroupIcon");

/** Tab ids that `/intelligence?tab=` accepts, so deep links can't land nowhere. */
const TAB_IDS = new Set(["chat", "segments", "sql"]);

/** Reference header status: enriched-time + wallet count + a Refresh action. */
function EnrichmentStatus() {
  const { status, progressing, watch } = useEnrichmentStatus();

  const refresh = useProtocolRefresh({
    failureMessage: "Failed to refresh enrichment",
    onStarted: (res, { allowPartial }) => {
      watch();
      const wallets = res?.walletsEnqueued ?? 0;
      toast.success(
        allowPartial
          ? "Refreshing as many wallets as your Onchain credits allow - metrics will populate shortly."
          : wallets > 0
            ? `Enriching ${formatCount(wallets)} wallets - metrics will populate shortly.`
            : "Enrichment started. Save contract addresses in Settings to seed more wallets."
      );
    },
  });

  const text = enrichmentStatusText(status);
  const busy = refresh.isPending || progressing;

  return (
    <div className="flex items-center gap-4 text-sm">
      <RefreshExceedsCreditsDialog
        message={refresh.overCreditsMessage}
        pending={refresh.isPending}
        onRefreshWhatFits={refresh.refreshWhatFits}
        onClose={refresh.dismissOverCredits}
      />
      <span
        className="flex items-center gap-1.5 text-muted-foreground"
        title={text.detail || undefined}
      >
        <CheckIcon aria-hidden="true" className="h-4 w-4 text-success" />
        {text.line}
      </span>
      <button
        type="button"
        onClick={refresh.refresh}
        disabled={refresh.isPending}
        title="Re-enrich your wallets' on-chain data"
        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 font-medium text-foreground shadow-sm transition-colors hover:border-primary/40 hover:bg-muted/50 disabled:opacity-60"
      >
        <ArrowPathIcon
          aria-hidden="true"
          className={cn("h-4 w-4 text-primary", busy && "animate-spin")}
        />
        {busy ? "Refreshing…" : "Refresh data"}
      </button>
    </div>
  );
}

export default function IntelligencePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabFromUrl = searchParams?.get("tab") ?? null;
  // ⌘K "Ask Intelligence" lands here with the question in ?q=.
  const qParam = searchParams?.get("q")?.trim();
  const askedQuestion = qParam && qParam.length > 0 ? qParam : undefined;
  const searchParamsString = searchParams?.toString() ?? "";

  const [activeTab, setActiveTab] = useState("chat");
  const { mode: workspaceMode } = useWorkspaceMode();

  // The chat sends ?q= on mount (a child effect, so it runs first); then the
  // question leaves the address, so a reload or Back does not ask it again.
  useEffect(() => {
    if (!askedQuestion) return;
    const next = new URLSearchParams(searchParamsString);
    next.delete("q");
    const rest = next.toString();
    router.replace(`/intelligence${rest ? `?${rest}` : ""}`, { scroll: false });
  }, [askedQuestion, router, searchParamsString]);

  useEffect(() => {
    if (typeof tabFromUrl !== "string") return;
    if (!TAB_IDS.has(tabFromUrl)) return;
    setActiveTab(tabFromUrl);
  }, [tabFromUrl]);

  const handleTabChange = useCallback(
    (tab: string) => {
      setActiveTab(tab);
      // History is a chat sub-view; leaving chat returns to the thread.
      if (tab !== "chat") setHistoryOpen(false);
      const next = new URLSearchParams(searchParamsString);
      next.set("tab", tab);
      router.replace(`/intelligence?${next.toString()}`, { scroll: false });
    },
    [router, searchParamsString]
  );

  const segmentsMetricsQuery = useQuery({
    queryKey: ["intelligence", "segments", "metrics"],
    queryFn: () => intelligenceService.getSegmentsMetrics(),
    retry: false,
    refetchOnWindowFocus: false,
  });

  const openEmailComposer = useCallback((_recipient: unknown) => {
    // Handled by the campaign flow; kept as a stable no-op here.
  }, []);

  const segmentsCount =
    typeof segmentsMetricsQuery.data?.segmentsCount === "number"
      ? segmentsMetricsQuery.data.segmentsCount
      : null;

  // History disclosure lives here so the tab-bar icon (right of Chat/Segments)
  // can drive the panel QueryTab renders. Shares the query key with QueryTab's
  // own read, so this adds no extra request; the count gates the icon.
  const [historyOpen, setHistoryOpen] = useState(false);
  const historyQuery = useQuery({
    queryKey: ["intelligence", "query", "history"],
    queryFn: async () => {
      const res = await intelligenceService.getQueryHistory();
      const items = Array.isArray(res)
        ? res
        : ((res as { items?: unknown[] }).items ?? []);
      return Array.isArray(items) ? items : [];
    },
    retry: false,
    refetchOnWindowFocus: false,
  });
  const historyCount = toQueryHistoryItems(historyQuery.data ?? []).length;

  // Left-aligned underline tabs. The shadcn TabsTrigger primitive bakes in
  // `flex-1` + a boxed active fill/shadow, so we explicitly neutralize those
  // (flex-none, transparent active bg in light AND dark, no shadow) and colour
  // only the bottom border on the active tab.
  const TAB_TRIGGER_CLASS =
    "relative h-auto flex-none gap-2 rounded-none border-0 border-b-2 border-transparent bg-transparent px-1 pb-2.5 text-sm font-medium text-muted-foreground shadow-none data-[state=active]:border-b-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none";

  // Nothing to ask about until there are people in the workspace: the teaching
  // empty state (v2.7 reference) stands in for the chat until then.
  if (workspaceMode === "empty") {
    return (
      <div className="mx-auto w-full max-w-7xl space-y-6">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
          Intelligence
        </h1>
        <SectionEmpty
          icon={SparklesIcon}
          title="Nothing to ask about yet"
          body="Intelligence answers questions about the people in your workspace: who signed up this week, who opened but never clicked, who has not heard from you in a month. Add contacts, a form or the SDK and you can start asking."
          waits={false}
          action={{
            label: "Add contacts",
            href: PRIVATE_ROUTES.AUDIENCE,
            icon: ArrowUpTrayIcon,
          }}
          secondary={{
            label: "Build a sign-up form",
            href: PRIVATE_ROUTES.FORMS,
            icon: ClipboardDocumentListIcon,
          }}
          onChain="Questions about holders, whales and mints open up once a contract is indexed."
          preview={{
            kind: "ask",
            questions: [
              "Who signed up this week?",
              "Who opened but never clicked?",
              "Who went dormant this month?",
            ],
          }}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-7xl flex-col gap-6">
      <div className="flex shrink-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
          Intelligence
        </h1>
        <EnrichmentStatus />
      </div>

      <div className="shrink-0">
        <ContractAddressNudge context="intelligence" />
      </div>

      <Tabs
        value={activeTab}
        onValueChange={handleTabChange}
        className="flex min-h-0 flex-1 flex-col gap-6"
      >
        <div className="flex shrink-0 items-center gap-4 border-b border-border">
          <TabsList className="h-auto justify-start gap-6 rounded-none border-0 bg-transparent p-0">
            <TabsTrigger value="chat" className={TAB_TRIGGER_CLASS}>
              <ChatBubbleLeftRightIcon aria-hidden="true" className="h-4 w-4" />
              Chat
            </TabsTrigger>
            <TabsTrigger value="segments" className={TAB_TRIGGER_CLASS}>
              <UserGroupIcon aria-hidden="true" className="h-4 w-4" />
              Segments
              {segmentsCount !== null ? (
                <span className="ml-1 rounded-full bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground">
                  {formatCount(segmentsCount)}
                </span>
              ) : null}
            </TabsTrigger>
            {/* SQL surface is intentionally hidden until we finalize the direction.
                The tab, routing (?tab=sql) and QueryTab sql surface below stay
                wired so it can be re-enabled by restoring this trigger. */}
            {/* <TabsTrigger value="sql" className={TAB_TRIGGER_CLASS}>
              <CodeBracketIcon aria-hidden="true" className="h-4 w-4" />
              SQL
            </TabsTrigger> */}
          </TabsList>

          {/* History lives at the far right of the tab row, icon-only, shown
              only in Agent chat and only when there are past runs. It opens the
              full History view (replacing the chat thread). */}
          {activeTab === "chat" && historyCount > 0 ? (
            <button
              type="button"
              aria-expanded={historyOpen}
              aria-label="Query history"
              title="Query history"
              onClick={() => setHistoryOpen((v) => !v)}
              className={cn(
                "ml-auto mb-1.5 rounded-lg p-1.5 transition-colors",
                historyOpen
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <ClockIcon aria-hidden="true" className="h-5 w-5" />
            </button>
          ) : null}
        </div>

        {/* Kept mounted (hidden on other tabs) rather than conditionally
            rendered, so the chat thread and its conversation id survive a trip
            to the Segments tab and back instead of resetting to a blank chat. */}
        <div
          hidden={activeTab !== "chat" && activeTab !== "sql"}
          className={
            activeTab === "chat" ? "flex min-h-0 flex-1 flex-col" : undefined
          }
        >
          <QueryTab
            autoAsk={askedQuestion}
            activeSurface={activeTab === "sql" ? "sql" : "chat"}
            openEmailComposer={openEmailComposer}
            setActiveTab={handleTabChange}
            historyOpen={historyOpen}
            onHistoryOpenChange={setHistoryOpen}
            className={
              activeTab === "chat" ? "flex min-h-0 flex-1 flex-col" : undefined
            }
          />
        </div>

        <TabsContent
          value="segments"
          className="min-h-0 flex-1 space-y-4 overflow-y-auto"
        >
          <SegmentsView />
        </TabsContent>
      </Tabs>
    </div>
  );
}
