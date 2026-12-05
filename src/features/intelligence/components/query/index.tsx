"use client";

import {
  ArrowLeft01Icon,
  ArrowUp01Icon,
  Attachment01Icon,
  Cancel01Icon,
  CheckmarkCircle02Icon,
  Copy01Icon,
  FlashIcon,
  Layers01Icon,
  Link01Icon,
  MailOpen01Icon,
  Megaphone01Icon,
  Mic01Icon,
  PlayIcon as PlayGlyph,
  RefreshIcon,
  SourceCodeIcon,
  SparklesIcon as SparklesGlyph,
  StopIcon as StopGlyph,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import { ChainLogo, hugeicon, MarkdownLite } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import { cn, isJsonObject } from "@/lib/utils";

import { ChatResultCard } from "./chat-result-card";
import { HistoryView } from "./history-view";
import { ProposedActionCard } from "./proposed-action-card";
import { SqlBlockchainLoader } from "./sql-blockchain-loader";
import { SqlResultsTable } from "./sql-results-table";
import { ThinkingTimeline } from "./thinking-timeline";
import {
  ROWS_PER_PAGE,
  SQL_STATUS_POLL_TIMEOUT_MS,
} from "@/features/intelligence/constants/query";
import { useAgentRun } from "@/features/intelligence/hooks/use-agent-run";
import { useAutoAsk } from "@/features/intelligence/hooks/use-auto-ask";
import { useChatSession } from "@/features/intelligence/hooks/use-chat-session";
import { useProtocolScope } from "@/features/intelligence/hooks/use-protocol-scope";
import { useQueryConversions } from "@/features/intelligence/hooks/use-query-conversions";
import { useSqlAssistant } from "@/features/intelligence/hooks/use-sql-assistant";
import { useSqlRun } from "@/features/intelligence/hooks/use-sql-run";
import {
  type IntelligenceAgentStructuredResult,
  type IntelligenceProposedAction,
  intelligenceService,
} from "@/features/intelligence/intelligence.service";
import type { StructuredResultRow } from "@/features/intelligence/types/query";
import { preferFormattedCell } from "@/features/intelligence/utils";
import { formatAgentFailureReport } from "@/features/intelligence/utils/query/agent-failure";
import { extractWalletsFromMessage } from "@/features/intelligence/utils/query/next-steps";
import {
  deriveChatChartSeries,
  describeStructuredAnswer,
  emptyResultMessage,
  findPreferredColumn,
  meaningfulStructuredRows,
  normalizeStructuredRows,
} from "@/features/intelligence/utils/query/result-shaping";
import {
  createStructuredRowKey,
  prettifyColumnLabel,
  selectVisibleColumns,
} from "@/features/intelligence/utils/query/row-cells";
import { toQueryHistoryItems } from "@/features/intelligence/utils/query-history";
import {
  asDisplayText,
  asIdentifierText,
  asNumber,
  formatCompactNumber,
  formatPercentValue,
  formatTimestamp,
  formatUsdValue,
  shareAsPercent,
  shareScaleOf,
} from "@/features/intelligence/utils/result-format";

const ArrowLeftIcon = hugeicon(ArrowLeft01Icon, "ArrowLeftIcon");
const ArrowPathIcon = hugeicon(RefreshIcon, "ArrowPathIcon");
const BoltIcon = hugeicon(FlashIcon, "BoltIcon");
const CheckCircleIcon = hugeicon(CheckmarkCircle02Icon, "CheckCircleIcon");
const CheckIcon = hugeicon(Tick02Icon, "CheckIcon");
const ChevronUpIcon = hugeicon(ArrowUp01Icon, "ChevronUpIcon");
const ClipboardDocumentIcon = hugeicon(Copy01Icon, "ClipboardDocumentIcon");
const CodeBracketIcon = hugeicon(SourceCodeIcon, "CodeBracketIcon");
const EnvelopeOpenIcon = hugeicon(MailOpen01Icon, "EnvelopeOpenIcon");
const LinkIcon = hugeicon(Link01Icon, "LinkIcon");
const MegaphoneIcon = hugeicon(Megaphone01Icon, "MegaphoneIcon");
const MicrophoneIcon = hugeicon(Mic01Icon, "MicrophoneIcon");
const PaperClipIcon = hugeicon(Attachment01Icon, "PaperClipIcon");
const PlayIcon = hugeicon(PlayGlyph, "PlayIcon");
const SparklesIcon = hugeicon(SparklesGlyph, "SparklesIcon");
const Square3Stack3DIcon = hugeicon(Layers01Icon, "Square3Stack3DIcon");
const StopIcon = hugeicon(StopGlyph, "StopIcon");
const XMarkIcon = hugeicon(Cancel01Icon, "XMarkIcon");

/**
 * Structured result table with client-side pagination, so a large SQL result
 * (thousands of rows) does not dump into the thread at once. First five columns,
 * eight rows a page, with prev/next and a running count once there is more than
 * one page.
 */
interface StructuredRowsTableProps {
  rows: StructuredResultRow[];
  preferredColumns?: string[];
}

function StructuredRowsTable({
  rows,
  preferredColumns,
}: StructuredRowsTableProps) {
  const [page, setPage] = useState(0);
  const visibleColumns = selectVisibleColumns(rows, preferredColumns);

  const pageCount = Math.max(1, Math.ceil(rows.length / ROWS_PER_PAGE));
  const current = Math.min(page, pageCount - 1);
  const start = current * ROWS_PER_PAGE;
  const pageRows = rows.slice(start, start + ROWS_PER_PAGE);

  return (
    <div className="overflow-hidden rounded-2xl border border-border/60 bg-background/60">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-border/60 text-sm">
          <thead className="bg-muted/30">
            <tr>
              {visibleColumns.map((column) => (
                <th
                  key={column}
                  className="px-4 py-3 text-left text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                >
                  {prettifyColumnLabel(column)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/40">
            {pageRows.map((row) => {
              const rowKey = createStructuredRowKey(
                row,
                visibleColumns,
                "structured-row"
              );
              return (
                <tr key={rowKey} className="bg-background/30">
                  {visibleColumns.map((column) => (
                    <td
                      key={`${rowKey}-${column}`}
                      className="px-4 py-3 align-top text-foreground/92"
                    >
                      {column.toLowerCase().includes("hash") ||
                      column.toLowerCase().includes("address")
                        ? asIdentifierText(row[column])
                        : asDisplayText(preferFormattedCell(row, column))}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {rows.length > ROWS_PER_PAGE ? (
        <div className="flex items-center justify-between gap-3 border-t border-border/60 px-4 py-2.5 text-xs text-muted-foreground">
          <span className="tabular-nums">
            Showing {start + 1}-{start + pageRows.length} of{" "}
            {rows.length.toLocaleString()}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage(current - 1)}
              disabled={current === 0}
              className="rounded-md border border-border/70 px-2 py-1 font-medium transition-colors enabled:hover:text-foreground disabled:opacity-40"
            >
              Prev
            </button>
            <span className="tabular-nums">
              {current + 1} / {pageCount}
            </span>
            <button
              type="button"
              onClick={() => setPage(current + 1)}
              disabled={current >= pageCount - 1}
              className="rounded-md border border-border/70 px-2 py-1 font-medium transition-colors enabled:hover:text-foreground disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

interface QueryTabProps {
  activeSurface: "chat" | "sql";
  openEmailComposer: (recipient: unknown) => void;
  setActiveTab: (tab: string) => void;
  /** Controlled history-panel disclosure, so the tab-bar History icon can drive
   *  the same panel. Falls back to internal state when omitted. */
  historyOpen?: boolean;
  onHistoryOpenChange?: (open: boolean) => void;
  // Seed the editor with a previously saved run (Reports tab "Open" action).
  // Mirrors the history-panel click-through: with a queryId the status poll +
  // results fetch re-open the saved run's data; with a chat prompt the agent
  // composer is pre-filled for a resend. Read once on mount.
  initialQueryId?: string | null;
  initialSql?: string;
  initialChatPrompt?: string;
  /** A question to send as soon as the chat opens (⌘K "Ask Intelligence"). */
  autoAsk?: string;
  /** Root className - the chat surface passes fill/flex classes so the message
   *  list scrolls inside a fixed viewport (ChatGPT-style) instead of growing the
   *  page. */
  className?: string;
}

export function QueryTab({
  activeSurface,
  openEmailComposer,
  setActiveTab,
  historyOpen: controlledHistoryOpen,
  onHistoryOpenChange,
  initialQueryId,
  initialSql,
  initialChatPrompt,
  autoAsk,
  className,
}: QueryTabProps) {
  const router = useRouter();
  const { scope, chainCoverageLabel } = useProtocolScope();
  const sql = useSqlRun({ initialSql, initialQueryId, activeSurface });
  const {
    sqlQuery,
    setSqlQuery,
    sqlCopied,
    handleCopySql,
    queryId,
    setQueryId,
    hasRunQuery,
    setHasRunQuery,
    validateMutation,
    runMutation,
    statusQuery,
    resultsQuery,
    summaryQuery,
    status,
    sqlStatusSettled,
    sqlPollTimedOut,
    retryStatusPoll,
    sqlRunError,
    statusFailureDetail,
    validationIssue,
    rows,
    columns,
    columnLabels,
    totalRows,
    page,
    pageCount,
    goPrevPage,
    goNextPage,
    selectedRows,
    toggleRowSelection,
    toggleAllRows,
    clearSelection,
    openQueryResult,
    trackSuggestionInteraction,
  } = sql;
  const {
    assistantPrompt,
    setAssistantPrompt,
    trimmedAssistantPrompt,
    generateSqlMutation,
    suggestionsMutation,
    starters,
    suggestionItems,
  } = useSqlAssistant(scope);
  const agent = useAgentRun({ scope, onQueryResolved: openQueryResult });
  const {
    chatMessages,
    streamingAnswer,
    streamFallbackUsed,
    reasoningTimeline,
    submit: submitAgent,
    stop: stopAgentRun,
  } = agent;
  const agentPending = agent.isPending;
  const chat = useChatSession({
    activeSurface,
    initialChatPrompt,
    controlledHistoryOpen,
    onHistoryOpenChange,
    chatMessages,
    agentPending,
    submitAgent,
  });
  const {
    chatPrompt,
    setChatPrompt,
    voice,
    attachment,
    attachmentUploading,
    clearAttachment,
    fileInputRef,
    handleFileSelected,
    chatThreadEndRef,
    submitChatPrompt,
    suggestedNext,
    historyOpen,
    setHistoryOpen,
    historyQuery,
  } = chat;
  const conversions = useQueryConversions({
    queryId,
    trackSuggestionInteraction,
    setActiveTab,
  });
  const {
    setSegmentWallets,
    saveReportMutation,
    createSegmentMutation,
    createCampaignMutation,
    nameDialogOpen,
    setNameDialogOpen,
    nameDialogKind,
    nameDialogValue,
    setNameDialogValue,
    openNameDialog,
    submitNameDialog,
    segmentResult,
    setSegmentResult,
    handleSaveReport,
    handleCreateSegment,
    handleCreateCampaign,
  } = conversions;

  useAutoAsk(autoAsk, submitChatPrompt);

  // Warms the schema cache for the SQL editor; result read elsewhere via cache.
  const _schemaQuery = useQuery({
    queryKey: ["intelligence", "schema"],
    queryFn: () => intelligenceService.getSchema(),
    retry: false,
    refetchOnWindowFocus: false,
  });

  const isQueryRunning =
    runMutation.isPending || agentPending || (!!queryId && !sqlStatusSettled);

  const isSqlRunning =
    runMutation.isPending || (!agentPending && !!queryId && !sqlStatusSettled);

  const { resetRun: resetAgentRun } = agent;
  const { loadSqlIntoEditor: loadSql } = sql;
  const loadSqlIntoEditor = useCallback(
    (nextQuery: string, suggestionId?: string) => {
      loadSql(nextQuery, suggestionId);
      resetAgentRun();
    },
    [loadSql, resetAgentRun]
  );

  const handleEmailRow = useCallback(
    (email: string) => openEmailComposer({ email }),
    [openEmailComposer]
  );

  const renderConversionActions = (opts: {
    forQueryId?: string;
    forWallets?: string[];
  }) => {
    const { forQueryId, forWallets } = opts;
    // Reports and campaigns reference a stored query; a segment can also be
    // built straight from the answer's wallets, so it's offered even when this
    // answer has no queryId (agentic/onchain answers).
    const hasQuery = typeof forQueryId === "string" && forQueryId.length > 0;
    const walletCount = forWallets?.length ?? 0;
    const canSegment = hasQuery || walletCount > 0;
    if (!canSegment) return null;
    // Point the shared query-scoped mutations at this message's result before
    // the dialog confirms, so actions on older messages target the right run.
    const targetQuery = () => {
      setQueryId(hasQuery ? forQueryId : null);
      setSegmentWallets(forWallets ?? []);
    };
    return (
      <div className="rounded-2xl border border-border/60 bg-background/60 p-4">
        <div className="mb-3">
          <div className="text-sm font-medium text-foreground">
            Use this result
          </div>
          <div className="text-xs text-muted-foreground">
            {hasQuery
              ? "Add these rows to your reports, or turn the wallets into a segment or campaign."
              : "Turn these wallets into an audience segment."}
          </div>
        </div>
        <div
          className={cn(
            "grid gap-2",
            hasQuery ? "sm:grid-cols-3" : "sm:grid-cols-1"
          )}
        >
          {hasQuery ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                targetQuery();
                openNameDialog("report");
              }}
              disabled={saveReportMutation.isPending}
              className="justify-start rounded-xl"
            >
              Add to reports
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              targetQuery();
              openNameDialog("segment");
            }}
            disabled={createSegmentMutation.isPending}
            className="justify-start rounded-xl"
          >
            Create segment
          </Button>
          {hasQuery ? (
            <Button
              type="button"
              onClick={() => {
                targetQuery();
                openNameDialog("campaign");
              }}
              disabled={createCampaignMutation.isPending}
              className="justify-start rounded-xl"
            >
              Launch campaign
            </Button>
          ) : null}
        </div>
      </div>
    );
  };
  const renderStructuredRowsTable = (
    structuredRows: StructuredResultRow[],
    preferredColumns?: string[]
  ) => (
    <StructuredRowsTable
      rows={structuredRows}
      preferredColumns={preferredColumns}
    />
  );
  const renderStructuredResult = (
    structuredResult: IntelligenceAgentStructuredResult
  ) => {
    // A confirm-gated action the agent proposed but did NOT run. Handled before
    // the "meaningful rows" guard below: a proposal is a single object row (tool
    // + summary + args), which that guard would otherwise treat as empty.
    if (structuredResult.kind === "proposed_action") {
      const row = isJsonObject(structuredResult.rows?.[0])
        ? (structuredResult.rows[0] as Record<string, unknown>)
        : {};
      const tool =
        typeof row.tool === "string" && row.tool.length > 0
          ? row.tool
          : (structuredResult.toolName ?? "");
      const summary =
        typeof row.summary === "string" && row.summary.length > 0
          ? row.summary
          : (structuredResult.summary ??
            "The assistant wants to take an action.");
      const args = isJsonObject(row.args) ? row.args : {};
      if (tool) {
        const action: IntelligenceProposedAction = {
          proposed: true,
          tool,
          summary,
          args,
        };
        return <ProposedActionCard action={action} />;
      }
    }

    const structuredRows = normalizeStructuredRows(structuredResult.rows);
    const holderColumn = findPreferredColumn(structuredRows, [
      "holder",
      "wallet_address",
      "wallet",
      "address",
      "owner",
      "name",
      "label",
    ]);
    const amountColumn = findPreferredColumn(structuredRows, [
      "balance",
      "amount",
      "quantity",
      "tokens",
      "value",
    ]);
    const shareColumn = findPreferredColumn(structuredRows, [
      "share",
      "percent",
      "percentage",
      "ownership",
      "pct",
    ]);
    const assetColumn = findPreferredColumn(structuredRows, [
      "symbol",
      "asset",
      "token",
      "currency",
      "name",
    ]);
    const usdValueColumn = findPreferredColumn(structuredRows, [
      "value_usd",
      "usd_value",
      "quote",
      "value",
      "price_usd",
    ]);
    const chainColumn = findPreferredColumn(structuredRows, [
      "chain",
      "network",
    ]);
    const hashColumn = findPreferredColumn(structuredRows, [
      "tx_hash",
      "transaction_hash",
      "hash",
      "signature",
    ]);
    const fromColumn = findPreferredColumn(structuredRows, [
      "from_address",
      "from",
      "sender",
    ]);
    const toColumn = findPreferredColumn(structuredRows, [
      "to_address",
      "to",
      "recipient",
    ]);
    const timeColumn = findPreferredColumn(structuredRows, [
      "block_signed_at",
      "timestamp",
      "time",
      "date",
    ]);
    const transactionValueColumn = findPreferredColumn(structuredRows, [
      "value_usd",
      "usd_value",
      "amount",
      "value",
    ]);
    const transactionTypeColumn = findPreferredColumn(structuredRows, [
      "method",
      "action",
      "type",
      "event",
    ]);
    const baseFeeColumn = findPreferredColumn(structuredRows, [
      "base_fee",
      "base_fee_gwei",
      "basefee",
      "basefee_gwei",
    ]);
    const standardFeeColumn = findPreferredColumn(structuredRows, [
      "standard",
      "average",
      "propose",
      "proposed",
    ]);
    const fastFeeColumn = findPreferredColumn(structuredRows, [
      "fast",
      "rapid",
      "instant",
      "priority",
    ]);
    const slowFeeColumn = findPreferredColumn(structuredRows, [
      "slow",
      "safe_low",
      "safelow",
      "low",
    ]);

    if (meaningfulStructuredRows(structuredRows).length === 0) {
      return (
        <div className="rounded-2xl border border-dashed border-border/60 bg-background/40 px-4 py-8 text-sm text-muted-foreground">
          {emptyResultMessage(structuredResult.kind)}
        </div>
      );
    }

    switch (structuredResult.kind) {
      case "token_holders": {
        const shareValues = structuredRows
          .map((row) => (shareColumn ? asNumber(row[shareColumn]) : null))
          .filter((value): value is number => value !== null);
        const shareScale = shareScaleOf(shareValues);
        const maxShare = Math.max(
          ...shareValues.map((v) => shareAsPercent(v, shareScale)),
          0
        );

        return (
          <div className="overflow-hidden rounded-2xl border border-primary/15 bg-card">
            <div className="flex items-center justify-between gap-3 border-b border-border/70 px-4 py-3.5 sm:px-5 sm:py-4">
              <div>
                <div className="text-sm font-medium text-foreground">
                  Ranked holders
                </div>
                <div className="text-xs text-muted-foreground">
                  Top holders ranked by balance
                </div>
              </div>
              <span className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-link">
                Top {structuredRows.length}
              </span>
            </div>
            <div className="divide-y divide-border">
              {structuredRows.slice(0, 8).map((row, index) => {
                const shareValue =
                  shareColumn !== null ? asNumber(row[shareColumn]) : null;
                const normalizedShare =
                  shareValue === null
                    ? 0
                    : shareAsPercent(shareValue, shareScale);
                const width =
                  normalizedShare > 0 && maxShare > 0
                    ? Math.max(10, (normalizedShare / maxShare) * 100)
                    : 0;
                const rowKey = createStructuredRowKey(
                  row,
                  [holderColumn, amountColumn, shareColumn, chainColumn],
                  "holder"
                );

                return (
                  <div
                    key={rowKey}
                    className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5 sm:px-5 sm:py-4"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-foreground/8 text-xs font-semibold text-foreground">
                      {index + 1}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-foreground">
                        {holderColumn
                          ? asIdentifierText(row[holderColumn])
                          : `Holder ${index + 1}`}
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted/60">
                        <div
                          className="h-full rounded-full bg-[linear-gradient(90deg,rgba(87,115,255,0.95),rgba(88,211,255,0.9))]"
                          style={{ width: `${width}%` }}
                        />
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium text-foreground">
                        {amountColumn
                          ? formatCompactNumber(row[amountColumn])
                          : "-"}
                      </div>
                      <div className="mt-1 text-xs text-muted-foreground">
                        {shareColumn
                          ? formatPercentValue(row[shareColumn], shareScale)
                          : "Share unavailable"}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      }
      case "wallet_balances":
      case "multichain_balances":
      case "historical_wallet_balances":
      case "native_token_balance":
      case "bitcoin_hd_wallet_balances":
      case "bitcoin_non_hd_wallet_balances":
      case "portfolio_value": {
        // Collapse dust: hide zero-balance rows behind a single summary line
        // instead of rendering empty cards and table rows.
        const isZeroBalanceRow = (row: StructuredResultRow) => {
          const amount = amountColumn ? asNumber(row[amountColumn]) : null;
          const usd = usdValueColumn ? asNumber(row[usdValueColumn]) : null;
          return (amount ?? 0) === 0 && (usd ?? 0) === 0;
        };
        const heldRows = structuredRows.filter((row) => !isZeroBalanceRow(row));
        const displayRows = heldRows.length > 0 ? heldRows : structuredRows;
        const hiddenCount = structuredRows.length - displayRows.length;
        return (
          <div className="space-y-4">
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {displayRows.slice(0, 6).map((row, index) => {
                const rowKey = createStructuredRowKey(
                  row,
                  [assetColumn, chainColumn, amountColumn, usdValueColumn],
                  "balance"
                );
                return (
                  <div
                    key={rowKey}
                    className="rounded-2xl border border-border/60 bg-card p-4 shadow-[0_20px_60px_-40px_rgba(70,120,255,0.42)]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-medium text-foreground">
                          {assetColumn
                            ? asDisplayText(row[assetColumn])
                            : `Asset ${index + 1}`}
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                          {chainColumn ? (
                            <>
                              <ChainLogo
                                chain={asDisplayText(row[chainColumn])}
                                size={12}
                              />
                              {asDisplayText(row[chainColumn])}
                            </>
                          ) : (
                            chainCoverageLabel
                          )}
                        </div>
                      </div>
                      <span className="rounded-full border border-border bg-foreground/5 px-2.5 py-1 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                        Balance
                      </span>
                    </div>
                    <div className="mt-5 text-2xl font-semibold tracking-tight text-foreground">
                      {amountColumn ? asDisplayText(row[amountColumn]) : "-"}
                    </div>
                    <div className="mt-2 text-sm text-link">
                      {usdValueColumn
                        ? formatUsdValue(row[usdValueColumn])
                        : "Value unavailable"}
                    </div>
                  </div>
                );
              })}
            </div>
            {renderStructuredRowsTable(displayRows, [
              assetColumn ?? "",
              amountColumn ?? "",
              usdValueColumn ?? "",
              chainColumn ?? "",
            ])}
            {hiddenCount > 0 ? (
              <div className="rounded-xl border border-border/50 bg-muted/20 px-4 py-2.5 text-xs text-muted-foreground">
                {hiddenCount} zero-balance token{hiddenCount === 1 ? "" : "s"}{" "}
                hidden
              </div>
            ) : null}
          </div>
        );
      }
      case "transactions":
      case "transaction":
      case "transaction_summary":
      case "multichain_transactions":
      case "block_transactions":
      case "bitcoin_transactions":
      case "erc20_token_transfers":
      case "log_events_by_address":
      case "log_events_by_topic": {
        return (
          <div className="space-y-3">
            {structuredRows.slice(0, 6).map((row, index) => {
              const rowKey = createStructuredRowKey(
                row,
                [
                  hashColumn,
                  timeColumn,
                  fromColumn,
                  toColumn,
                  transactionTypeColumn,
                ],
                "transaction"
              );
              return (
                <div
                  key={rowKey}
                  className="rounded-2xl border border-border/60 bg-card p-4 shadow-[0_18px_60px_-42px_rgba(58,171,255,0.35)]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-link">
                        {transactionTypeColumn
                          ? asDisplayText(row[transactionTypeColumn])
                          : "Transaction"}
                      </span>
                      {chainColumn ? (
                        <span className="flex items-center gap-1.5 rounded-full border border-border/60 px-2.5 py-1 text-[11px] text-muted-foreground">
                          <ChainLogo
                            chain={asDisplayText(row[chainColumn])}
                            size={12}
                          />
                          {asDisplayText(row[chainColumn])}
                        </span>
                      ) : null}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {timeColumn
                        ? formatTimestamp(row[timeColumn])
                        : `Event ${index + 1}`}
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <div className="font-mono text-sm text-foreground">
                      {hashColumn
                        ? asIdentifierText(row[hashColumn])
                        : `Tx ${index + 1}`}
                    </div>
                    <div className="text-sm text-link">
                      {transactionValueColumn
                        ? formatUsdValue(row[transactionValueColumn])
                        : "Value unavailable"}
                    </div>
                  </div>
                  {(fromColumn ?? toColumn) && (
                    <div className="mt-4 grid gap-3 md:grid-cols-2">
                      <div className="rounded-xl border border-border/50 bg-card/60 p-3">
                        <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                          From
                        </div>
                        <div className="mt-2 text-sm text-foreground">
                          {fromColumn ? asIdentifierText(row[fromColumn]) : "-"}
                        </div>
                      </div>
                      <div className="rounded-xl border border-border/50 bg-card/60 p-3">
                        <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                          To
                        </div>
                        <div className="mt-2 text-sm text-foreground">
                          {toColumn ? asIdentifierText(row[toColumn]) : "-"}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        );
      }
      case "gas_prices": {
        return (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {structuredRows.slice(0, 6).map((row, index) => {
              const rowKey = createStructuredRowKey(
                row,
                [
                  chainColumn,
                  slowFeeColumn,
                  standardFeeColumn,
                  fastFeeColumn,
                  baseFeeColumn,
                ],
                "gas"
              );
              return (
                <div
                  key={rowKey}
                  className="rounded-2xl border border-border/60 bg-card p-4 shadow-[0_20px_60px_-42px_rgba(130,96,255,0.44)]"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-sm font-medium text-foreground">
                      {chainColumn
                        ? asDisplayText(row[chainColumn])
                        : `Network ${index + 1}`}
                    </div>
                    <span className="rounded-full border border-border bg-foreground/5 px-2.5 py-1 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                      Fees
                    </span>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-border/50 bg-card/60 p-3">
                      <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                        Slow
                      </div>
                      <div className="mt-2 text-lg font-semibold text-foreground">
                        {slowFeeColumn
                          ? asDisplayText(row[slowFeeColumn])
                          : "-"}
                      </div>
                    </div>
                    <div className="rounded-xl border border-border/50 bg-card/60 p-3">
                      <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                        Standard
                      </div>
                      <div className="mt-2 text-lg font-semibold text-foreground">
                        {standardFeeColumn
                          ? asDisplayText(row[standardFeeColumn])
                          : "-"}
                      </div>
                    </div>
                    <div className="rounded-xl border border-border/50 bg-card/60 p-3">
                      <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                        Fast
                      </div>
                      <div className="mt-2 text-lg font-semibold text-foreground">
                        {fastFeeColumn
                          ? asDisplayText(row[fastFeeColumn])
                          : "-"}
                      </div>
                    </div>
                    <div className="rounded-xl border border-border/50 bg-card/60 p-3">
                      <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                        Base fee
                      </div>
                      <div className="mt-2 text-lg font-semibold text-foreground">
                        {baseFeeColumn
                          ? asDisplayText(row[baseFeeColumn])
                          : "-"}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        );
      }
      default:
        return renderStructuredRowsTable(structuredRows);
    }
  };

  // When the host passes a fill className (chat surface), the card stretches to
  // its parent and the message list scrolls inside a fixed viewport - ChatGPT
  // style - instead of growing the page. Without it (tests, SQL), it keeps a
  // sensible min-height and flows normally.
  const chatFill = Boolean(className);

  // The SQL run outcome (loader / error / empty / results table). Rendered inside
  // the History surface for a replayed SQL run, and under the (hidden) SQL editor
  // surface - never stacked beneath the chat thread.
  const sqlResultsNode = isSqlRunning ? (
    <SqlBlockchainLoader query={sqlQuery} />
  ) : sqlRunError ? (
    <div
      role="alert"
      className="rounded-xl border border-destructive/40 bg-destructive/5 px-5 py-6"
    >
      <div className="text-sm font-medium text-destructive">
        Query failed to run
      </div>
      <p className="mt-2 whitespace-pre-wrap break-words text-sm text-foreground/90">
        {sqlRunError}
      </p>
      <p className="mt-3 text-xs text-muted-foreground">
        Fix the SQL above and run it again.
      </p>
    </div>
  ) : hasRunQuery ? (
    status === "failed" ? (
      <div
        role="alert"
        className="rounded-xl border border-destructive/40 bg-destructive/5 px-5 py-6"
      >
        <div className="text-sm font-medium text-destructive">Query failed</div>
        <p className="mt-2 whitespace-pre-wrap break-words font-mono text-sm text-foreground/90">
          {statusFailureDetail ??
            "The query failed to execute, and the backend returned no further detail."}
        </p>
        <p className="mt-3 text-xs text-muted-foreground">
          Fix the SQL above and run it again.
        </p>
      </div>
    ) : sqlPollTimedOut && status !== "completed" ? (
      <div
        role="alert"
        className="rounded-xl border border-destructive/40 bg-destructive/5 px-5 py-6"
      >
        <div className="text-sm font-medium text-destructive">
          Query timed out
        </div>
        <p className="mt-2 text-sm text-foreground/90">
          The query was still running after{" "}
          {Math.round(SQL_STATUS_POLL_TIMEOUT_MS / 1000)} seconds, so we stopped
          waiting.
          {statusQuery.error instanceof Error
            ? ` Last status check failed: ${statusQuery.error.message}`
            : ""}
        </p>
        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={retryStatusPoll}
            className="rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted/40"
          >
            Check again
          </button>
          <span className="text-xs text-muted-foreground">
            or simplify the query and run it again.
          </span>
        </div>
      </div>
    ) : resultsQuery.isError ? (
      <div
        role="alert"
        className="rounded-xl border border-destructive/40 bg-destructive/5 px-5 py-6"
      >
        <div className="text-sm font-medium text-destructive">
          Couldn&apos;t load results
        </div>
        <p className="mt-2 whitespace-pre-wrap break-words text-sm text-foreground/90">
          {resultsQuery.error instanceof Error
            ? resultsQuery.error.message
            : "Failed to load query results"}
        </p>
        <div className="mt-4">
          <button
            type="button"
            onClick={() => {
              resultsQuery.refetch().catch(() => undefined);
            }}
            className="rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted/40"
          >
            Try again
          </button>
        </div>
      </div>
    ) : rows.length === 0 && !resultsQuery.isSuccess ? (
      // Terminal status reached but the paginated results are still on their
      // way - keep the loader up rather than flashing an empty table.
      <SqlBlockchainLoader query={sqlQuery} />
    ) : rows.length === 0 ? (
      <div className="rounded-xl border border-border bg-card px-5 py-8 text-center">
        <div className="text-sm font-medium text-foreground">
          Query ran successfully - 0 rows returned
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          The SQL executed without errors but matched no rows. Adjust the
          filters and run it again.
        </p>
      </div>
    ) : (
      <SqlResultsTable
        rows={rows}
        columns={columns}
        columnLabels={columnLabels}
        selectedRows={selectedRows}
        onToggleAll={toggleAllRows}
        onToggleRow={toggleRowSelection}
        onClearSelection={clearSelection}
        totalRows={typeof totalRows === "number" ? totalRows : 0}
        winbackPotential={summaryQuery.data?.winbackPotential}
        queryId={queryId}
        status={status}
        page={page}
        pageCount={pageCount}
        onPrevPage={goPrevPage}
        onNextPage={goNextPage}
        onSaveReport={handleSaveReport}
        onCreateSegment={handleCreateSegment}
        onCreateCampaign={handleCreateCampaign}
        savePending={saveReportMutation.isPending}
        segmentPending={createSegmentMutation.isPending}
        campaignPending={createCampaignMutation.isPending}
        onEmail={handleEmailRow}
      />
    )
  ) : null;

  return (
    <div className={className ?? "space-y-4"}>
      {activeSurface === "chat" ? (
        historyOpen ? (
          hasRunQuery ? (
            <div
              className={cn(
                "relative overflow-hidden rounded-2xl border border-border bg-card",
                chatFill && "flex min-h-0 flex-1 flex-col"
              )}
            >
              <div className="flex items-center gap-3 border-b border-border px-5 py-3">
                <button
                  type="button"
                  onClick={() => setHasRunQuery(false)}
                  aria-label="Back to history"
                  title="Back to history"
                  className="rounded-lg p-1 text-muted-foreground transition-colors hover:bg-muted/40 hover:text-foreground"
                >
                  <ArrowLeftIcon aria-hidden="true" className="h-4 w-4" />
                </button>
                <span className="text-sm font-medium text-foreground">
                  Query result
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setHasRunQuery(false);
                    setHistoryOpen(false);
                  }}
                  aria-label="Close history"
                  className="ml-auto rounded-lg p-1 text-muted-foreground transition-colors hover:bg-muted/40 hover:text-foreground"
                >
                  <XMarkIcon aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>
              <div
                className={cn(
                  "p-4",
                  chatFill && "min-h-0 flex-1 overflow-y-auto"
                )}
              >
                {sqlResultsNode}
              </div>
            </div>
          ) : (
            <HistoryView
              items={toQueryHistoryItems(historyQuery.data ?? [])}
              chatFill={chatFill}
              onClose={() => setHistoryOpen(false)}
              onSelect={(it) => {
                if (it.isAgent) {
                  // Agent runs are conversational - drop back into the chat
                  // composer with the prompt reloaded.
                  setChatPrompt(it.q);
                  setHistoryOpen(false);
                } else {
                  // SQL runs stay in History and open their result here.
                  setSqlQuery(it.q);
                  setQueryId(it.qid);
                  setHasRunQuery(true);
                }
              }}
            />
          )
        ) : (
          <div
            className={cn(
              "relative overflow-hidden rounded-2xl border border-border bg-card",
              chatFill && "flex min-h-0 flex-1 flex-col"
            )}
          >
            <div
              className={cn(
                "relative grid grid-rows-[1fr_auto]",
                chatFill ? "min-h-0 flex-1" : "min-h-[520px] md:min-h-[640px]"
              )}
            >
              <div className="min-h-0 overflow-y-auto px-4 py-5 sm:px-6 sm:py-6">
                <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
                  {chatMessages.length > 0 ? (
                    <>
                      {chatMessages.map((message) =>
                        message.role === "user" ? (
                          <div key={message.id} className="flex justify-end">
                            <div className="max-w-[78%] rounded-[14px_14px_4px_14px] border border-primary/30 bg-primary px-4 py-3 text-sm text-primary-foreground shadow-[0_22px_60px_-28px_rgba(86,112,255,0.7)]">
                              <div className="leading-6">{message.content}</div>
                              {message.attachmentName ? (
                                <div className="mt-2 flex items-center gap-1.5 border-t border-primary-foreground/20 pt-2 text-xs text-primary-foreground/80">
                                  <PaperClipIcon
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  <span className="max-w-[220px] truncate">
                                    {message.attachmentName}
                                  </span>
                                </div>
                              ) : null}
                            </div>
                          </div>
                        ) : (
                          <div key={message.id} className="w-full">
                            <div className="space-y-5">
                              {message.structuredResult ? (
                                (() => {
                                  const structured = message.structuredResult;
                                  const {
                                    genericKind,
                                    title,
                                    prose,
                                    showTable,
                                    showFallback,
                                  } = describeStructuredAnswer(
                                    structured,
                                    message.content
                                  );
                                  return (
                                    <div className="space-y-4">
                                      {!genericKind ? (
                                        <div className="text-sm font-medium text-foreground">
                                          {title}
                                        </div>
                                      ) : null}
                                      {prose.length > 0 ? (
                                        <MarkdownLite
                                          text={prose}
                                          className="text-sm text-foreground/90"
                                        />
                                      ) : null}
                                      {showTable ? (
                                        <ChatResultCard
                                          tableContent={renderStructuredResult(
                                            structured
                                          )}
                                          series={deriveChatChartSeries(
                                            structured
                                          )}
                                        />
                                      ) : null}
                                      {showFallback ? (
                                        <p className="text-sm text-muted-foreground">
                                          I ran that but there was nothing to
                                          show. Try rephrasing or adding a bit
                                          more detail.
                                        </p>
                                      ) : null}
                                      {(() => {
                                        // Full actions when there's a stored
                                        // query; a segment-only action when the
                                        // answer just has wallets (no queryId).
                                        const walletsFromAnswer =
                                          extractWalletsFromMessage(message);
                                        if (message.queryReady) {
                                          return renderConversionActions({
                                            forQueryId: message.queryId,
                                            forWallets: walletsFromAnswer,
                                          });
                                        }
                                        if (walletsFromAnswer.length > 0) {
                                          return renderConversionActions({
                                            forWallets: walletsFromAnswer,
                                          });
                                        }
                                        return null;
                                      })()}
                                    </div>
                                  );
                                })()
                              ) : message.content.trim().length > 0 ? (
                                <MarkdownLite
                                  text={message.content}
                                  className="text-sm leading-6 text-foreground/90"
                                  copyable
                                />
                              ) : message.kind === "error" ? null : (
                                <p className="text-sm text-muted-foreground">
                                  I didn&apos;t get a response for that. Please
                                  try again.
                                </p>
                              )}

                              {message.kind === "error" &&
                              message.errorReport ? (
                                <div className="rounded-[24px] border border-error/20 bg-error-bg p-4">
                                  <div className="flex items-center justify-between gap-3">
                                    <div className="text-[11px] uppercase tracking-[0.16em] text-error">
                                      Bug report
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const report = message.errorReport;
                                        if (!report) return;
                                        navigator.clipboard
                                          .writeText(
                                            formatAgentFailureReport(report)
                                          )
                                          .catch(() => {
                                            // Copy failure should not block the visible bug report.
                                          });
                                        toast.success("Bug details copied");
                                      }}
                                      className="inline-flex items-center gap-1 rounded-full border border-error/20 bg-error-bg px-2.5 py-1 text-[11px] font-medium text-error transition-colors hover:bg-error/15"
                                    >
                                      <ClipboardDocumentIcon
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                      />
                                      Copy
                                    </button>
                                  </div>
                                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                                    <div>
                                      <div className="text-[11px] uppercase tracking-[0.14em] text-error">
                                        Status
                                      </div>
                                      <div className="mt-1 text-sm text-error">
                                        {message.errorReport.statusCode ??
                                          "Unknown"}
                                      </div>
                                    </div>
                                    <div>
                                      <div className="text-[11px] uppercase tracking-[0.14em] text-error">
                                        Time
                                      </div>
                                      <div className="mt-1 text-sm text-error">
                                        {message.errorReport.at}
                                      </div>
                                    </div>
                                    {message.errorReport.requestId ? (
                                      <div>
                                        <div className="text-[11px] uppercase tracking-[0.14em] text-error">
                                          Request ID
                                        </div>
                                        <div className="mt-1 break-all font-mono text-xs text-error">
                                          {message.errorReport.requestId}
                                        </div>
                                      </div>
                                    ) : null}
                                    {message.errorReport.conversationId ? (
                                      <div>
                                        <div className="text-[11px] uppercase tracking-[0.14em] text-error">
                                          Conversation ID
                                        </div>
                                        <div className="mt-1 break-all font-mono text-xs text-error">
                                          {message.errorReport.conversationId}
                                        </div>
                                      </div>
                                    ) : null}
                                  </div>
                                  <div className="mt-3">
                                    <div className="text-[11px] uppercase tracking-[0.14em] text-error">
                                      Failure
                                    </div>
                                    <div className="mt-1 text-sm leading-6 text-error">
                                      {message.errorReport.message}
                                    </div>
                                  </div>
                                </div>
                              ) : null}

                              {message.queryReady ? (
                                <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-3 text-[11px] text-muted-foreground">
                                  <span className="rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1 text-link">
                                    Turn into report, campaign, or segment below
                                  </span>
                                </div>
                              ) : null}
                            </div>
                          </div>
                        )
                      )}
                      {agentPending ? (
                        <ThinkingTimeline
                          steps={reasoningTimeline}
                          recovering={streamFallbackUsed}
                          answerPreview={streamingAnswer}
                        />
                      ) : null}
                    </>
                  ) : (
                    <div className="flex flex-col items-center px-4 py-10 text-center">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl text-primary shadow-[0_20px_50px_-28px_rgba(86,112,255,0.8)]">
                        <SparklesIcon className="h-6 w-6" aria-hidden="true" />
                      </div>
                      <h2 className="mt-5 max-w-md text-xl font-medium tracking-[-0.02em] text-foreground">
                        Ask anything about onchain activity
                      </h2>
                      <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                        Trace token holders, compare wallets, analyze gas - or
                        cross-chain behaviour with email, push and campaign
                        engagement, in plain English.
                      </p>

                      <div className="mt-6 grid w-full max-w-xl gap-2.5 sm:grid-cols-2">
                        {[
                          {
                            title: "Top holders by token",
                            kind: "on-chain" as const,
                            icon: LinkIcon,
                            prompt:
                              "Show me the top 10 holders for this token contract.",
                          },
                          {
                            title: "Wallet balances across chains",
                            kind: "on-chain" as const,
                            icon: Square3Stack3DIcon,
                            prompt:
                              "Compare this wallet's balances across EVM and Solana.",
                          },
                          {
                            title: "Wallets that opened but never clicked",
                            kind: "off-chain" as const,
                            icon: EnvelopeOpenIcon,
                            prompt:
                              "Which wallets opened our last email but never clicked?",
                          },
                          {
                            title: "Best-converting campaign by segment",
                            kind: "off-chain" as const,
                            icon: MegaphoneIcon,
                            prompt:
                              "Which campaign converted best, broken down by segment?",
                          },
                        ].map((chip) => {
                          const Icon = chip.icon;
                          return (
                            <button
                              key={chip.title}
                              type="button"
                              onClick={() => submitChatPrompt(chip.prompt)}
                              className="group flex items-center justify-between gap-3 rounded-2xl border border-border bg-muted/30 px-4 py-3 text-left text-sm text-foreground transition-colors hover:border-primary/30 hover:bg-primary/[0.06]"
                            >
                              <span className="flex min-w-0 items-center gap-2.5">
                                <Icon
                                  aria-hidden="true"
                                  className="h-4 w-4 shrink-0 text-muted-foreground"
                                />
                                <span className="min-w-0">{chip.title}</span>
                              </span>
                              <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                                {chip.kind}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  <div ref={chatThreadEndRef} />
                </div>
              </div>

              <div className="px-4 py-3 backdrop-blur sm:px-6 sm:py-4">
                <div className="mx-auto flex w-full max-w-5xl flex-col gap-3">
                  {attachmentUploading ? (
                    <div className="flex w-fit items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground">
                      <PaperClipIcon
                        className="h-3.5 w-3.5 animate-pulse"
                        aria-hidden="true"
                      />
                      Uploading file...
                    </div>
                  ) : attachment ? (
                    <div className="flex w-fit items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-1.5 text-xs text-foreground">
                      <PaperClipIcon
                        className="h-3.5 w-3.5 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <span className="max-w-[240px] truncate">
                        {attachment.name}
                      </span>
                      <button
                        type="button"
                        aria-label="Remove attachment"
                        onClick={clearAttachment}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <XMarkIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ) : null}
                  <div className="flex items-end gap-2 rounded-[14px] border border-border bg-muted/40 p-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] transition-all focus-within:border-primary/40 focus-within:ring-2 focus-within:ring-primary/25">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".csv,.tsv,.txt,.md,.json,.pdf"
                      className="hidden"
                      onChange={(e) => {
                        handleFileSelected(e.target.files?.[0] ?? null);
                        e.target.value = "";
                      }}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      aria-label="Attach a file"
                      title="Attach a file (.csv, .txt, .md, .json, .pdf)"
                      disabled={attachmentUploading}
                      onClick={() => fileInputRef.current?.click()}
                      className="h-11 w-11 shrink-0 rounded-full p-0 text-muted-foreground transition-colors hover:text-foreground"
                    >
                      <PaperClipIcon className="h-5 w-5" aria-hidden="true" />
                    </Button>
                    <textarea
                      id="agent-chat-input"
                      aria-label="Ask the on-chain agent"
                      value={chatPrompt}
                      onChange={(e) => setChatPrompt(e.target.value)}
                      onKeyDown={(e) => {
                        // Tab accepts the ghost suggestion (Claude Code style)
                        // when the input is empty, instead of moving focus.
                        if (
                          e.key === "Tab" &&
                          !e.shiftKey &&
                          chatPrompt.length === 0 &&
                          suggestedNext
                        ) {
                          e.preventDefault();
                          setChatPrompt(suggestedNext.prompt);
                          return;
                        }
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          if (agentPending) return;
                          submitChatPrompt(chatPrompt);
                        }
                      }}
                      rows={1}
                      className="max-h-44 min-h-[44px] w-full resize-none bg-transparent px-3 py-2.5 text-sm leading-6 text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
                      placeholder={
                        chatPrompt.length === 0 && suggestedNext
                          ? suggestedNext.prompt
                          : "Ask anything about onchain activity…"
                      }
                    />
                    {voice.supported ? (
                      <Button
                        type="button"
                        variant="ghost"
                        aria-label={
                          voice.listening ? "Stop dictation" : "Dictate"
                        }
                        title={voice.listening ? "Stop dictation" : "Dictate"}
                        onClick={voice.toggle}
                        className="h-11 w-11 shrink-0 rounded-full p-0 text-muted-foreground transition-colors hover:text-foreground"
                      >
                        <MicrophoneIcon
                          className={
                            voice.listening
                              ? "h-5 w-5 animate-pulse text-primary"
                              : "h-5 w-5"
                          }
                          aria-hidden="true"
                        />
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      aria-label={agentPending ? "Stop" : "Send"}
                      title={agentPending ? "Stop" : "Send"}
                      onClick={() =>
                        agentPending
                          ? stopAgentRun()
                          : submitChatPrompt(chatPrompt)
                      }
                      disabled={
                        !agentPending &&
                        chatPrompt.trim().length === 0 &&
                        !attachment
                      }
                      className={
                        agentPending
                          ? "h-11 w-11 shrink-0 rounded-full bg-foreground/10 p-0 text-foreground transition-all hover:bg-foreground/20"
                          : "h-11 w-11 shrink-0 rounded-full bg-primary text-primary-foreground p-0 shadow-[0_14px_34px_-16px_color-mix(in_srgb,var(--primary)_90%,transparent)] transition-all hover:shadow-[0_18px_40px_-14px_var(--primary)]"
                      }
                    >
                      {agentPending ? (
                        <StopIcon className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronUpIcon className="h-4 w-4" aria-hidden="true" />
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )
      ) : (
        <>
          <div className="group relative overflow-hidden rounded-2xl border border-primary/20 bg-card shadow-[0_28px_80px_-48px_rgba(66,118,255,0.75)] transition-shadow focus-within:shadow-[0_28px_90px_-40px_rgba(66,118,255,0.9)]">
            {/* ambient glow */}
            <div className="ocs-anim-float-glow pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-primary/25 blur-3xl" />
            {/* editor window header */}
            <div className="relative flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-border px-4 py-3">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="h-2.5 w-2.5 rounded-full bg-error/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-warning/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-success/80" />
                </span>
                <div className="flex items-center gap-2">
                  <CodeBracketIcon
                    className="h-4 w-4 text-primary"
                    aria-hidden="true"
                  />
                  <span className="font-mono text-xs text-link/90">
                    query.sql
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleCopySql}
                  className="rounded-md p-1.5 text-primary transition-colors hover:bg-muted hover:text-foreground"
                  aria-label={sqlCopied ? "Copied" : "Copy SQL"}
                >
                  {sqlCopied ? (
                    <CheckIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ClipboardDocumentIcon
                      className="h-3.5 w-3.5"
                      aria-hidden="true"
                    />
                  )}
                </button>

                <Popover>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      aria-label="AI SQL assistant"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/15 px-3 py-1.5 text-xs font-medium text-link transition-colors hover:bg-primary/25"
                    >
                      <SparklesIcon
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                      AI assist
                    </button>
                  </PopoverTrigger>
                  <PopoverContent
                    align="end"
                    className="w-[min(420px,calc(100vw-2rem))] rounded-2xl border-border/70 bg-card/95 p-4 backdrop-blur"
                  >
                    <div className="space-y-4">
                      <div>
                        <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                          <SparklesIcon
                            className="h-4 w-4 text-primary"
                            aria-hidden="true"
                          />
                          AI SQL assistant
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Describe what you want - generate SQL, get ideas, or
                          start from a template.
                        </p>
                      </div>

                      <div className="space-y-2">
                        <textarea
                          value={assistantPrompt}
                          onChange={(e) => setAssistantPrompt(e.target.value)}
                          placeholder="e.g. Find dormant high-value wallets that have an email on file"
                          className="min-h-[70px] w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary/30"
                        />
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            onClick={() => generateSqlMutation.mutate()}
                            disabled={
                              generateSqlMutation.isPending ||
                              trimmedAssistantPrompt.length === 0
                            }
                            className="flex-1"
                          >
                            {generateSqlMutation.isPending ? (
                              <ArrowPathIcon
                                className="mr-2 h-4 w-4 animate-spin"
                                aria-hidden="true"
                              />
                            ) : (
                              <SparklesIcon
                                className="mr-2 h-4 w-4"
                                aria-hidden="true"
                              />
                            )}
                            Generate SQL
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => suggestionsMutation.mutate()}
                            disabled={
                              suggestionsMutation.isPending ||
                              trimmedAssistantPrompt.length === 0
                            }
                          >
                            {suggestionsMutation.isPending ? (
                              <ArrowPathIcon
                                className="h-4 w-4 animate-spin"
                                aria-hidden="true"
                              />
                            ) : (
                              "Ideas"
                            )}
                          </Button>
                        </div>
                      </div>

                      {generateSqlMutation.data?.sql ? (
                        <div className="rounded-lg border border-primary/20 bg-primary/5 p-3">
                          {generateSqlMutation.data.explanation ? (
                            <p className="text-xs leading-5 text-muted-foreground">
                              {generateSqlMutation.data.explanation}
                            </p>
                          ) : null}
                          <pre className="mt-2 max-h-32 overflow-auto rounded-md bg-background p-2 font-mono text-[11px] leading-5 text-foreground">
                            {generateSqlMutation.data.sql}
                          </pre>
                          <Button
                            type="button"
                            size="sm"
                            className="mt-2"
                            onClick={() =>
                              loadSqlIntoEditor(
                                generateSqlMutation.data?.sql ?? ""
                              )
                            }
                          >
                            Use this SQL
                          </Button>
                        </div>
                      ) : null}

                      {suggestionItems.length > 0 ? (
                        <div className="space-y-2">
                          <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                            Suggestions
                          </div>
                          {suggestionItems.map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() =>
                                s.sqlDraft
                                  ? loadSqlIntoEditor(s.sqlDraft, s.id)
                                  : setAssistantPrompt(s.prompt ?? s.title)
                              }
                              className="w-full rounded-lg border border-border bg-background p-3 text-left transition-colors hover:border-primary/30 hover:bg-muted/40"
                            >
                              <div className="text-sm font-medium text-foreground">
                                {s.title}
                              </div>
                              {s.reason ? (
                                <p className="mt-1 text-xs text-muted-foreground">
                                  {s.reason}
                                </p>
                              ) : null}
                            </button>
                          ))}
                        </div>
                      ) : null}

                      {starters.length > 0 ? (
                        <div className="space-y-2">
                          <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                            Starter queries
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {starters.slice(0, 6).map((starter) => (
                              <button
                                key={starter.id}
                                type="button"
                                onClick={() => loadSqlIntoEditor(starter.query)}
                                className="rounded-full border border-border bg-background px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-muted/40 hover:text-foreground"
                              >
                                {starter.title}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </PopoverContent>
                </Popover>
                {(() => {
                  const isValidated =
                    !validateMutation.isPending &&
                    validateMutation.data?.valid === true;
                  return (
                    <button
                      onClick={() => validateMutation.mutate()}
                      disabled={validateMutation.isPending}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                        isValidated
                          ? "border-success/40 bg-success-bg text-success hover:bg-success/20"
                          : "border-border bg-muted/50 text-link hover:bg-muted"
                      }`}
                    >
                      {validateMutation.isPending ? (
                        <ArrowPathIcon
                          className="h-3.5 w-3.5 animate-spin text-primary"
                          aria-hidden="true"
                        />
                      ) : isValidated ? (
                        <CheckCircleIcon
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      ) : (
                        <BoltIcon
                          className="h-3.5 w-3.5 text-primary"
                          aria-hidden="true"
                        />
                      )}
                      {isValidated ? "Valid" : "Validate"}
                    </button>
                  );
                })()}
                <button
                  onClick={() => runMutation.mutate()}
                  disabled={isQueryRunning}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground shadow-[0_12px_30px_-12px_rgba(86,112,255,0.9)] transition-all hover:bg-primary/90 hover:shadow-[0_16px_36px_-12px_rgba(86,112,255,1)] disabled:opacity-50"
                >
                  {isQueryRunning ? (
                    <ArrowPathIcon
                      className="h-3.5 w-3.5 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <PlayIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Run
                </button>
              </div>
            </div>
            {/* editor body */}
            <div className="relative">
              <div className="pointer-events-none absolute inset-0 opacity-[0.13] [background-image:linear-gradient(rgba(122,140,255,0.18)_1px,transparent_1px),linear-gradient(90deg,rgba(122,140,255,0.18)_1px,transparent_1px)] [background-size:22px_22px]" />
              {/* blockchain chain accent gutter */}
              <div className="pointer-events-none absolute inset-y-0 left-0 flex w-9 flex-col items-center justify-start gap-3 border-r border-border/60 bg-muted/20 py-4">
                {["g0", "g1", "g2", "g3", "g4", "g5"].map((k) => (
                  <span
                    key={k}
                    className="h-1.5 w-1.5 rounded-full bg-primary/40"
                  />
                ))}
              </div>
              <textarea
                aria-label="SQL query editor"
                value={sqlQuery}
                onChange={(e) => {
                  setSqlQuery(e.target.value);
                  // Editing invalidates the last validation → clear the check.
                  if (validateMutation.data) validateMutation.reset();
                }}
                className="relative z-10 h-[260px] w-full resize-none bg-transparent py-4 pl-12 pr-4 font-mono text-sm leading-6 text-foreground caret-primary placeholder:text-muted-foreground/60 focus:outline-none"
                placeholder={`SELECT\n  wallet,\n  email\nFROM users\nLIMIT 50;`}
                spellCheck={false}
              />
            </div>
            {/* footer */}
            <div className="relative flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-border px-4 py-2 text-[11px] text-muted-foreground">
              <span>Read-only SELECT against your organization data.</span>
              <span className="font-mono">
                {sqlQuery.length === 0
                  ? "0 lines"
                  : `${sqlQuery.split("\n").length} lines`}{" "}
                · {sqlQuery.length} chars
              </span>
            </div>
            {validationIssue ? (
              <div
                role="alert"
                className="relative border-t border-destructive/30 bg-destructive/5 px-4 py-2.5 text-xs text-destructive"
              >
                {validationIssue}
              </div>
            ) : null}
          </div>
        </>
      )}

      {/* SQL outcomes render under the (hidden) SQL editor surface only. In chat
          they belong to the History surface, so they never stack with the chat
          thread - see the historyOpen branch above. */}
      {activeSurface === "sql" ? sqlResultsNode : null}

      <Dialog open={nameDialogOpen} onOpenChange={setNameDialogOpen}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>
              {nameDialogKind === "report"
                ? "Save report"
                : nameDialogKind === "segment"
                  ? "Create segment"
                  : "Create campaign"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3">
            <Input
              value={nameDialogValue}
              onChange={(e) => setNameDialogValue(e.target.value)}
              placeholder={
                nameDialogKind === "campaign"
                  ? "Campaign subject (optional)"
                  : "Name"
              }
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter") submitNameDialog();
              }}
            />

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setNameDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={submitNameDialog}
                disabled={
                  nameDialogKind !== "campaign" &&
                  nameDialogValue.trim().length === 0
                }
              >
                Confirm
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={segmentResult !== null}
        onOpenChange={(open) => {
          if (!open) setSegmentResult(null);
        }}
      >
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Segment created</DialogTitle>
          </DialogHeader>
          {segmentResult ? (
            <div className="space-y-4">
              <div className="flex items-start gap-3 rounded-xl border border-success/25 bg-success-bg p-3">
                <CheckCircleIcon
                  className="mt-0.5 h-5 w-5 shrink-0 text-success"
                  aria-hidden="true"
                />
                <p className="text-sm leading-6 text-foreground">
                  The wallets from this result are now a reusable segment, ready
                  for campaigns and automations.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-border bg-card p-3">
                  <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                    Profiles
                  </div>
                  <div className="mt-1 text-lg font-semibold text-foreground">
                    {typeof segmentResult.profileCount === "number"
                      ? segmentResult.profileCount.toLocaleString()
                      : "-"}
                  </div>
                </div>
                <div className="rounded-xl border border-border bg-card p-3">
                  <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                    New contacts
                  </div>
                  <div className="mt-1 text-lg font-semibold text-foreground">
                    {typeof segmentResult.contactsCreated === "number"
                      ? segmentResult.contactsCreated.toLocaleString()
                      : "-"}
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSegmentResult(null);
                    // Segments list lives on the audience surface.
                    router.push("/audience");
                  }}
                >
                  Audience segments
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    const { segmentId } = segmentResult;
                    setSegmentResult(null);
                    setActiveTab("segments");
                    // Client-side navigation keeps the persistent dashboard
                    // layout and the just-invalidated segments cache.
                    router.push(`/intelligence/segments/detail/${segmentId}`);
                  }}
                >
                  View segment
                </Button>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
