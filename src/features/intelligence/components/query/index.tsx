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
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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

import { useVoiceInput } from "@/hooks/use-voice-input";
import { cn, isJsonObject } from "@/lib/utils";

import { ChatResultCard } from "./chat-result-card";
import { HistoryView } from "./history-view";
import { ProposedActionCard } from "./proposed-action-card";
import { SqlBlockchainLoader } from "./sql-blockchain-loader";
import { SqlResultsTable } from "./sql-results-table";
import { ThinkingTimeline } from "./thinking-timeline";
import {
  ALLOWED_UPLOAD_RE,
  DEFAULT_MCP_CHAINS,
  DEFAULT_SQL_QUERY,
  MAX_UPLOAD_BYTES,
  ROWS_PER_PAGE,
  SQL_STATUS_POLL_INTERVAL_MS,
  SQL_STATUS_POLL_TIMEOUT_MS,
  THINKING_NOISE_EVENTS,
} from "@/features/intelligence/constants/query";
import { useAutoAsk } from "@/features/intelligence/hooks/use-auto-ask";
import {
  type IntelligenceAgentQueryResponse,
  type IntelligenceAgentStep,
  type IntelligenceAgentStructuredResult,
  type IntelligenceProposedAction,
  intelligenceService,
} from "@/features/intelligence/intelligence.service";
import type {
  ChatMessage,
  NextStep,
  StreamActivityEntry,
  StructuredResultRow,
  SuggestionSector,
} from "@/features/intelligence/types/query";
import { preferFormattedCell } from "@/features/intelligence/utils";
import { toExecutableSql } from "@/features/intelligence/utils/executable-sql";
import {
  formatAgentFailureReport,
  toAgentFailureReport,
} from "@/features/intelligence/utils/query/agent-failure";
import {
  extractAnswerToken,
  extractConversationId,
  getFallbackReasoningActivity,
  isAbortError,
  toStreamActivityEntry,
  toStreamFinalResponse,
  toStreamStep,
} from "@/features/intelligence/utils/query/agent-stream";
import {
  buildNextSteps,
  extractWalletsFromMessage,
} from "@/features/intelligence/utils/query/next-steps";
import {
  deriveChatChartSeries,
  describeStructuredAnswer,
  emptyResultMessage,
  findPreferredColumn,
  isStructuredResult,
  meaningfulStructuredRows,
  normalizeStructuredRows,
} from "@/features/intelligence/utils/query/result-shaping";
import {
  createStructuredRowKey,
  prettifyColumnLabel,
  selectVisibleColumns,
  toRunColumnKeys,
  toRunColumnLabels,
  toRunRows,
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
  const queryClient = useQueryClient();
  const router = useRouter();
  const [sqlQuery, setSqlQuery] = useState(initialSql ?? DEFAULT_SQL_QUERY);
  // Transient "Copied" feedback on the SQL copy button (repo idiom: small
  // state + timeout, cleared on unmount so it never fires after teardown).
  const [sqlCopied, setSqlCopied] = useState(false);
  const sqlCopiedTimeoutRef = useRef<number | null>(null);
  const [queryId, setQueryId] = useState<string | null>(initialQueryId ?? null);
  // Wallets to seed a segment from when the targeted answer has no stored query
  // (agentic/onchain answers) - set alongside/instead of queryId by an action.
  const [segmentWallets, setSegmentWallets] = useState<string[]>([]);
  const [hasRunQuery, setHasRunQuery] = useState(Boolean(initialQueryId));
  // Bounded status polling: once the poll exceeds SQL_STATUS_POLL_TIMEOUT_MS
  // we stop and show an explicit timeout error (with a retry) in the results
  // area - a run must never end with nothing visible.
  const [sqlPollTimedOut, setSqlPollTimedOut] = useState(false);
  const sqlPollStartedAtRef = useRef<number | null>(null);
  const [page, setPage] = useState(1);
  const limit = 50;
  const [selectedRows, setSelectedRows] = useState<string[]>([]);
  const [nameDialogOpen, setNameDialogOpen] = useState(false);
  const [nameDialogKind, setNameDialogKind] = useState<
    "report" | "segment" | "campaign"
  >("report");
  const [nameDialogValue, setNameDialogValue] = useState("");
  // Result of a successful "Create segment" - drives the confirmation dialog
  // (profile/contact counts + links) instead of navigating away immediately.
  const [segmentResult, setSegmentResult] = useState<{
    segmentId: string;
    profileCount?: number;
    contactsCreated?: number;
  } | null>(null);
  const [chatPrompt, setChatPrompt] = useState(initialChatPrompt ?? "");
  const voice = useVoiceInput(
    (text) =>
      setChatPrompt((prev) => (prev.trim() ? `${prev.trim()} ${text}` : text)),
    (message) => toast.error(message)
  );
  const [attachment, setAttachment] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [attachmentUploading, setAttachmentUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [historyOpenLocal, setHistoryOpenLocal] = useState(false);
  // Controlled when the page drives it from the tab-bar icon, else self-owned.
  const historyOpen = controlledHistoryOpen ?? historyOpenLocal;
  const setHistoryOpen = (next: boolean) => {
    setHistoryOpenLocal(next);
    onHistoryOpenChange?.(next);
  };
  const [assistantPrompt, setAssistantPrompt] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const chatThreadEndRef = useRef<HTMLDivElement | null>(null);
  const agentAbortRef = useRef<AbortController | null>(null);
  const [protocolSearch] = useState("");
  const [selectedProtocolId] = useState("");
  const [activeConversationId, setActiveConversationId] = useState<
    string | null
  >(null);
  const [lastSubmittedChatPrompt, setLastSubmittedChatPrompt] = useState("");
  const [selectedSector] = useState<SuggestionSector>("general");
  const [selectedChains] = useState<string[]>([...DEFAULT_MCP_CHAINS]);
  const [streamActivity, setStreamActivity] = useState<StreamActivityEntry[]>(
    []
  );
  // Answer text streamed token-by-token off the SSE `answer_token` events, shown
  // in the thinking bubble so the answer visibly forms before the durable query
  // resolves. Purely additive UI over the authoritative blocking result - if the
  // backend never streams tokens this stays "" and behavior is unchanged.
  const [streamingAnswer, setStreamingAnswer] = useState("");
  const [streamFallbackUsed, setStreamFallbackUsed] = useState(false);
  const [activeSuggestionId, setActiveSuggestionId] = useState<string | null>(
    null
  );
  const handleCopySql = useCallback(() => {
    navigator.clipboard
      .writeText(sqlQuery)
      .then(() => {
        setSqlCopied(true);
        if (sqlCopiedTimeoutRef.current !== null) {
          window.clearTimeout(sqlCopiedTimeoutRef.current);
        }
        sqlCopiedTimeoutRef.current = window.setTimeout(() => {
          setSqlCopied(false);
          sqlCopiedTimeoutRef.current = null;
        }, 2000);
      })
      .catch(() => {
        toast.error("Failed to copy SQL to clipboard");
      });
  }, [sqlQuery]);

  useEffect(
    () => () => {
      if (sqlCopiedTimeoutRef.current !== null) {
        window.clearTimeout(sqlCopiedTimeoutRef.current);
      }
    },
    []
  );

  // What we actually send to validate/run - leading comments stripped so the
  // backend sees a query that starts with SELECT/WITH.
  const executableSql = toExecutableSql(sqlQuery);
  const trimmedAssistantPrompt = assistantPrompt.trim();
  const normalizedProtocolSearch = protocolSearch.trim();
  const [primaryChain] = selectedChains;

  // Warms the schema cache for the SQL editor; result read elsewhere via cache.
  const _schemaQuery = useQuery({
    queryKey: ["intelligence", "schema"],
    queryFn: () => intelligenceService.getSchema(),
    retry: false,
    refetchOnWindowFocus: false,
  });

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

  const startersQuery = useQuery({
    queryKey: ["intelligence", "query", "starters"],
    queryFn: () => intelligenceService.getQueryStarters(),
    retry: false,
    refetchOnWindowFocus: false,
  });

  const protocolsQuery = useQuery({
    queryKey: [
      "intelligence",
      "query",
      "protocols",
      {
        search: normalizedProtocolSearch,
        sector: selectedSector,
        chains: selectedChains,
      },
    ],
    queryFn: () =>
      intelligenceService.listQueryProtocols({
        search:
          normalizedProtocolSearch.length > 0
            ? normalizedProtocolSearch
            : undefined,
        sector: selectedSector === "general" ? undefined : selectedSector,
        chain: selectedChains.length === 1 ? primaryChain : undefined,
      }),
    retry: false,
    refetchOnWindowFocus: false,
  });

  const protocols = useMemo(
    () => protocolsQuery.data?.items ?? [],
    [protocolsQuery.data?.items]
  );

  const selectedProtocol = useMemo(
    () => protocols.find((protocol) => protocol.id === selectedProtocolId),
    [protocols, selectedProtocolId]
  );
  const chainCoverageLabel = useMemo(() => {
    if (selectedChains.length === 0) return "Auto / multichain";
    const families = new Set(
      selectedChains.map((chain) =>
        chain.includes("solana") ? "Solana" : "EVM"
      )
    );
    if (families.size === 2) return "EVM + Solana";
    return families.has("Solana") ? "Solana" : "EVM";
  }, [selectedChains]);

  const trackSuggestionInteraction = useCallback(
    async (payload: {
      selected?: boolean;
      executed?: boolean;
      saved?: boolean;
      convertedToSegment?: boolean;
      convertedToCampaign?: boolean;
      metadata?: Record<string, unknown>;
    }) => {
      if (!activeSuggestionId) return;
      try {
        await intelligenceService.trackQuerySuggestion(
          activeSuggestionId,
          payload
        );
      } catch {
        // Analytics should never block the main query flow.
      }
    },
    [activeSuggestionId]
  );
  const buildAgentRequest = useCallback(
    (prompt: string, attachmentFileId?: string) => ({
      conversationId: activeConversationId ?? undefined,
      message: prompt,
      prompt,
      attachmentFileId,
      protocol: selectedProtocol?.name,
      chain: selectedChains.length === 1 ? primaryChain : undefined,
      chains: selectedChains.length > 0 ? selectedChains : undefined,
      contractAddresses:
        Array.isArray(selectedProtocol?.contractAddresses) &&
        selectedProtocol.contractAddresses.length > 0
          ? selectedProtocol.contractAddresses
          : undefined,
      // "fast" runs the agent's decision loop on the chat model (Claude Sonnet)
      // rather than escalating every step to the slow reasoning model, which was
      // making interactive answers take ~2 minutes. Sonnet answers these
      // tool-using questions correctly and in a fraction of the time; reserve
      // "best" for offline/deep analysis, not the live chat.
      mode: "auto" as const,
      useProjectSettings: true,
      useProtocolRegistry: true,
    }),
    [
      activeConversationId,
      primaryChain,
      selectedChains,
      selectedProtocol?.contractAddresses,
      selectedProtocol?.name,
    ]
  );

  const validateMutation = useMutation({
    mutationFn: async () => {
      if (executableSql.length === 0) {
        throw new Error("Write a SQL query first");
      }
      return intelligenceService.validateQuery({ query: executableSql });
    },
    onSuccess: (res) => {
      // Inline check-mark on the button signals success; surface problems
      // (invalid SQL) in the toaster instead of a standalone panel.
      if (!res.valid) {
        const detail = Array.isArray(res.suggestions)
          ? res.suggestions.filter((s) => s.trim().length > 0).join(" ")
          : "";
        toast.error(
          detail.length > 0 ? detail : "Query needs a tweak before it can run."
        );
      }
    },
    onError: (err) => {
      const message =
        err instanceof Error ? err.message : "Failed to validate query";
      toast.error(message);
    },
  });

  const runMutation = useMutation({
    mutationFn: async () => {
      if (executableSql.length === 0) {
        throw new Error("Write a SQL query first");
      }
      return intelligenceService.runQuery({ query: executableSql });
    },
    onSuccess: (res) => {
      setQueryId(res.queryId);
      setHasRunQuery(true);
      setPage(1);
      setSelectedRows([]);
      trackSuggestionInteraction({
        executed: true,
        metadata: { source: "sql-run" },
      });
    },
    onError: (err) => {
      const message =
        err instanceof Error ? err.message : "Failed to run query";
      toast.error(message);
    },
  });

  const agentMutation = useMutation<
    IntelligenceAgentQueryResponse,
    Error,
    { prompt: string; attachmentFileId?: string }
  >({
    mutationFn: async ({ prompt, attachmentFileId }) => {
      const trimmedPrompt = prompt.trim();
      if (trimmedPrompt.length === 0 && !attachmentFileId) {
        throw new Error("Write a message first");
      }
      const request = buildAgentRequest(trimmedPrompt, attachmentFileId);
      setStreamActivity([]);
      setStreamingAnswer("");
      setStreamFallbackUsed(false);

      const collectedSteps: IntelligenceAgentStep[] = [];
      let streamFinalResponse: IntelligenceAgentQueryResponse | undefined;
      const streamAbortController = new AbortController();
      // Lets the user stop a long-running agent; also tears down the SSE stream.
      const runAbort = new AbortController();
      agentAbortRef.current = runAbort;
      runAbort.signal.addEventListener("abort", () =>
        streamAbortController.abort()
      );

      const streamPromise = intelligenceService
        .streamAgentQuery(request, {
          signal: streamAbortController.signal,
          onEvent: (event) => {
            const eventConversationId = extractConversationId(event.data);
            if (eventConversationId) {
              setActiveConversationId(eventConversationId);
            }

            // Answer tokens stream into the live preview, not the step timeline.
            const answerToken = extractAnswerToken(event);
            if (answerToken !== null) {
              setStreamingAnswer((prev) => prev + answerToken);
              return;
            }

            // Skip the agent's internal scaffolding events (booting, loading the
            // resource/tool catalogs, generic "next step"). They are the same on
            // every run and add noise, not insight - the timeline should show the
            // decisions and tool calls that are specific to THIS question.
            if (THINKING_NOISE_EVENTS.has(event.type ?? "")) return;

            const activityEntry = toStreamActivityEntry(event);
            setStreamActivity((prev) =>
              [
                ...prev.filter(
                  (entry) =>
                    !(
                      entry.label === activityEntry.label &&
                      entry.detail === activityEntry.detail &&
                      entry.tone === activityEntry.tone
                    )
                ),
                {
                  id: `${event.type ?? "event"}-${prev.length}-${Date.now()}`,
                  ...activityEntry,
                },
              ].slice(-12)
            );

            const nextStep = toStreamStep(event);
            if (
              nextStep &&
              !collectedSteps.some(
                (step) =>
                  step.toolName === nextStep.toolName &&
                  step.description === nextStep.description
              )
            ) {
              collectedSteps.push(nextStep);
            }

            const maybeResponse = toStreamFinalResponse(event, collectedSteps);
            if (maybeResponse) {
              streamFinalResponse = maybeResponse;
            }
          },
        })
        .catch((error) => {
          if (isAbortError(error)) return;
          setStreamFallbackUsed(true);
        });

      // The SSE stream is the single source of truth. It drives the live
      // progress UI and emits the final answer - with plan, structuredResult and
      // steps - on its `final` event, so awaiting it is ONE agent run per
      // message. The parallel blocking queryAgent + deterministic planAgent that
      // used to run alongside it were a second and third execution of the SAME
      // turn; the stream already carries everything they returned.
      await streamPromise;

      if (streamFinalResponse) {
        if (typeof streamFinalResponse.conversationId === "string") {
          setActiveConversationId(streamFinalResponse.conversationId);
        }
        return streamFinalResponse;
      }

      // The stream failed or ended without a final answer - fall back to a
      // SINGLE blocking run rather than leave the user empty-handed.
      setStreamFallbackUsed(true);
      const fallback = await intelligenceService.queryAgent(
        request,
        undefined,
        {
          signal: runAbort.signal,
        }
      );
      if (typeof fallback.conversationId === "string") {
        setActiveConversationId(fallback.conversationId);
      }
      return fallback;
    },
    onSuccess: (res: IntelligenceAgentQueryResponse) => {
      if (
        typeof res.conversationId === "string" &&
        res.conversationId.length > 0
      ) {
        setActiveConversationId(res.conversationId);
      }
      const assistantToolSteps = Array.isArray(res.steps)
        ? res.steps
            .map((step) => ({
              toolName:
                typeof step.toolName === "string" ? step.toolName : undefined,
              title: typeof step.title === "string" ? step.title : undefined,
              description:
                typeof step.description === "string"
                  ? step.description
                  : undefined,
            }))
            // Steps with no content render as bare "Step N" boxes - drop them.
            .filter(
              (step) => step.title ?? step.toolName ?? step.description ?? false
            )
            .slice(0, 4)
        : undefined;
      const structuredResult = isStructuredResult(res.structuredResult)
        ? {
            ...res.structuredResult,
            rows: normalizeStructuredRows(res.structuredResult.rows),
          }
        : null;
      const assistantMessage =
        res.status === "needs_clarification" &&
        typeof res.question === "string" &&
        res.question.trim().length > 0
          ? {
              id: `assistant-${Date.now()}`,
              role: "assistant" as const,
              content: res.question,
              kind: "question" as const,
              rationale:
                typeof res.rationale === "string" ? res.rationale : undefined,
              confidence:
                typeof res.confidence === "number" ? res.confidence : undefined,
              queryReady: false,
              toolSteps: assistantToolSteps,
              mode: res.mode,
              conversationId: res.conversationId,
              structuredResult: null,
            }
          : res.status === "answered" &&
              (structuredResult ||
                (typeof res.answer === "string" &&
                  res.answer.trim().length > 0))
            ? {
                id: `assistant-${Date.now()}`,
                role: "assistant" as const,
                content: typeof res.answer === "string" ? res.answer : "",
                kind: "answer" as const,
                rationale:
                  typeof res.rationale === "string" ? res.rationale : undefined,
                confidence:
                  typeof res.confidence === "number"
                    ? res.confidence
                    : undefined,
                queryReady:
                  typeof res.queryId === "string" && res.queryId.length > 0,
                queryId:
                  typeof res.queryId === "string" && res.queryId.length > 0
                    ? res.queryId
                    : undefined,
                toolSteps: assistantToolSteps,
                mode: res.mode,
                conversationId: res.conversationId,
                structuredResult,
              }
            : null;

      if (assistantMessage) {
        setChatMessages((prev) => [...prev, assistantMessage]);
      }

      if (typeof res.queryId === "string" && res.queryId.length > 0) {
        setQueryId(res.queryId);
        setHasRunQuery(true);
        setPage(1);
        setSelectedRows([]);
      } else {
        setQueryId(null);
        setHasRunQuery(false);
      }

      // Agent runs spend on-chain data credits - refresh the meter.
      queryClient
        .invalidateQueries({ queryKey: ["intelligence", "credits"] })
        .catch(() => undefined);
    },
    onError: (err) => {
      // User pressed Stop (or the run was aborted) - exit quietly.
      const msg = err instanceof Error ? err.message.toLowerCase() : "";
      if (
        isAbortError(err) ||
        msg.includes("canceled") ||
        msg.includes("cancelled") ||
        msg.includes("aborted")
      ) {
        setStreamActivity((prev) => [
          ...prev.slice(-3),
          {
            id: `stream-stopped-${Date.now()}`,
            label: "Stopped",
            detail: "Run cancelled.",
            tone: "warning",
          },
        ]);
        return;
      }
      const errorReport = toAgentFailureReport(err, {
        prompt: lastSubmittedChatPrompt,
        conversationId: activeConversationId,
      });
      const { message } = errorReport;
      console.error("[intelligence] agent chat failure", errorReport, err);
      setStreamActivity((prev) => [
        ...prev.slice(-3),
        {
          id: `stream-error-${Date.now()}`,
          label: "Error",
          detail: message,
          tone: "error",
        },
      ]);
      setChatMessages((prev) => [
        ...prev,
        {
          id: `assistant-error-${Date.now()}`,
          role: "assistant",
          kind: "error",
          // Lead with actionable guidance for known failures (agent not
          // configured, out of credits, rate-limited); fall back to a generic,
          // de-branded line. The raw backend message stays in the bug report.
          content:
            errorReport.guidance ??
            "I couldn't complete that request. Please try again or refine the prompt.",
          rationale: message,
          errorReport,
          queryReady: false,
        },
      ]);
      toast.error(
        errorReport.guidance
          ? "The on-chain agent isn't available right now."
          : "I couldn't complete that request."
      );
    },
    onSettled: () => {
      agentAbortRef.current = null;
      // The committed message now owns the answer; drop the live preview.
      setStreamingAnswer("");
    },
  });

  const stopAgentRun = useCallback(() => {
    agentAbortRef.current?.abort();
    agentAbortRef.current = null;
  }, []);

  const handleFileSelected = useCallback(async (file: File | null) => {
    if (!file) return;
    if (!ALLOWED_UPLOAD_RE.test(file.name)) {
      toast.error("Supported files: .csv, .tsv, .txt, .md, .json, .pdf.");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      toast.error("That file is over the 5 MB limit.");
      return;
    }
    setAttachmentUploading(true);
    try {
      const uploaded = await intelligenceService.uploadAttachment(file);
      setAttachment(uploaded);
    } catch {
      toast.error("Could not upload that file. Please try again.");
    } finally {
      setAttachmentUploading(false);
    }
  }, []);

  const submitChatPrompt = useCallback(
    (prompt: string) => {
      const trimmedPrompt = prompt.trim();
      if (trimmedPrompt.length === 0 && !attachment) return;

      // The user sees their own words plus a file chip; the agent receives the
      // file id, which the server resolves to text and folds in as data. The raw
      // content never rides the client request.
      const displayText =
        trimmedPrompt.length > 0
          ? trimmedPrompt
          : `Take a look at ${attachment?.name ?? "the attached file"}.`;

      setChatMessages((prev) => [
        ...prev,
        {
          id: `user-${Date.now()}`,
          role: "user",
          content: displayText,
          attachmentName: attachment?.name,
        },
      ]);
      setLastSubmittedChatPrompt(displayText);
      setChatPrompt("");
      const attachmentFileId = attachment?.id;
      setAttachment(null);
      agentMutation.mutate({ prompt: displayText, attachmentFileId });
    },
    [agentMutation, attachment]
  );

  useAutoAsk(autoAsk, submitChatPrompt);

  useEffect(() => {
    if (activeSurface !== "chat") return;
    const node = chatThreadEndRef.current;
    if (!node || typeof node.scrollIntoView !== "function") return;
    node.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [activeSurface, chatMessages.length, agentMutation.isPending]);

  const suggestionsMutation = useMutation({
    mutationFn: async () => {
      if (trimmedAssistantPrompt.length === 0) {
        throw new Error("Write a prompt first");
      }
      return intelligenceService.getQuerySuggestions({
        prompt: trimmedAssistantPrompt,
        protocol: selectedProtocol?.name,
        sector: selectedSector,
        chain: selectedChains.length === 1 ? primaryChain : undefined,
        contractAddresses:
          Array.isArray(selectedProtocol?.contractAddresses) &&
          selectedProtocol.contractAddresses.length > 0
            ? selectedProtocol.contractAddresses
            : undefined,
        includeSql: true,
        limit: 3,
        mode: "best",
      });
    },
    onError: (err) => {
      const message =
        err instanceof Error ? err.message : "Failed to load query ideas";
      toast.error(message);
    },
  });

  const generateSqlMutation = useMutation({
    mutationFn: async () => {
      if (trimmedAssistantPrompt.length === 0) {
        throw new Error("Write a prompt first");
      }
      return intelligenceService.generateSql({
        prompt: trimmedAssistantPrompt,
        mode: "best",
      });
    },
    onError: (err) => {
      const message =
        err instanceof Error ? err.message : "Failed to generate SQL";
      toast.error(message);
    },
  });

  const statusQuery = useQuery({
    queryKey: ["intelligence", "query", queryId, "status"],
    queryFn: async () =>
      queryId ? intelligenceService.getQueryStatus(queryId) : null,
    enabled: !!queryId,
    retry: false,
    refetchOnWindowFocus: false,
    refetchInterval: (q) => {
      const s = (q.state.data as { status?: string } | null)?.status;
      if (s === "completed" || s === "failed") return false;
      const startedAt = sqlPollStartedAtRef.current;
      if (
        startedAt !== null &&
        Date.now() - startedAt >= SQL_STATUS_POLL_TIMEOUT_MS
      ) {
        // Bounded polling: give up and surface an explicit timeout state.
        setSqlPollTimedOut(true);
        return false;
      }
      return SQL_STATUS_POLL_INTERVAL_MS;
    },
  });

  // Every new run restarts the polling clock and clears a previous timeout.
  useEffect(() => {
    sqlPollStartedAtRef.current = queryId ? Date.now() : null;
    setSqlPollTimedOut(false);
  }, [queryId]);

  const resultsQuery = useQuery({
    queryKey: ["intelligence", "query", queryId, "results", { page, limit }],
    queryFn: async () =>
      queryId
        ? intelligenceService.getQueryResults(queryId, { page, limit })
        : null,
    // The SQL `run` returns rows + a "completed" status inline, so don't make
    // the results fetch depend solely on the separate status poll (the backend
    // surfaces results directly; status may resolve later or not at all).
    enabled:
      !!queryId &&
      (statusQuery.data?.status === "completed" ||
        runMutation.data?.status === "completed"),
    retry: false,
    refetchOnWindowFocus: false,
  });

  const summaryQuery = useQuery({
    queryKey: ["intelligence", "query", queryId, "summary"],
    queryFn: async () =>
      queryId ? intelligenceService.getQuerySummary(queryId) : null,
    enabled: !!queryId && statusQuery.data?.status === "completed",
    retry: false,
    refetchOnWindowFocus: false,
  });

  const saveReportMutation = useMutation({
    mutationFn: async (name: string) => {
      if (!queryId) throw new Error("No query to save");
      return intelligenceService.saveQuery(queryId, { name });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["intelligence", "reports"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["intelligence", "reports", "metrics"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["intelligence", "reports", "summary"],
      });
      toast.success("Report saved");
      trackSuggestionInteraction({
        saved: true,
        metadata: { destination: "report" },
      });
      setActiveTab("reports");
    },
    onError: (err) => {
      const message =
        err instanceof Error ? err.message : "Failed to save report";
      toast.error(message);
    },
  });

  const createSegmentMutation = useMutation({
    mutationFn: async (name: string) => {
      // A stored query is preferred; an agentic/onchain answer has none, so seed
      // the segment from the answer's own wallet rows instead.
      if (queryId) {
        return intelligenceService.createSegmentFromQuery({ queryId, name });
      }
      if (segmentWallets.length > 0) {
        return intelligenceService.createSegmentFromWallets({
          wallets: segmentWallets,
          name,
        });
      }
      throw new Error("No wallets in this result to build a segment from");
    },
    onSuccess: async (res) => {
      await queryClient.invalidateQueries({
        queryKey: ["intelligence", "segments"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["intelligence", "segments", "metrics"],
      });
      trackSuggestionInteraction({
        convertedToSegment: true,
        metadata: { destination: "segment" },
      });
      // Confirmation dialog (profileCount + contactsCreated) instead of an
      // immediate redirect - the user chooses where to go next.
      setSegmentResult({
        segmentId: res.segmentId,
        profileCount:
          typeof res.profileCount === "number" ? res.profileCount : undefined,
        contactsCreated:
          typeof res.contactsCreated === "number"
            ? res.contactsCreated
            : undefined,
      });
    },
    onError: (err) => {
      const message =
        err instanceof Error ? err.message : "Failed to create segment";
      toast.error(message);
    },
  });

  const createCampaignMutation = useMutation({
    mutationFn: async (subject: string) => {
      if (!queryId) throw new Error("No query to use");
      return intelligenceService.createCampaignFromQuery({ queryId, subject });
    },
    onSuccess: (res) => {
      trackSuggestionInteraction({
        convertedToCampaign: true,
        metadata: { destination: "campaign" },
      });
      window.location.href = `/campaigns/editor?campaign=${encodeURIComponent(
        res.campaignId
      )}`;
    },
    onError: (err) => {
      const message =
        err instanceof Error ? err.message : "Failed to create campaign";
      toast.error(message);
    },
  });

  const latestRunData = runMutation.data;
  const status = statusQuery.data?.status ?? latestRunData?.status ?? "";
  // A run is settled only at a terminal status (or once the bounded poll gave
  // up). Anything else - "running", "queued", a status endpoint that errors
  // between polls - keeps the loader up instead of a silent blank area.
  const sqlStatusSettled =
    status === "completed" || status === "failed" || sqlPollTimedOut;
  const isQueryRunning =
    runMutation.isPending ||
    agentMutation.isPending ||
    (!!queryId && !sqlStatusSettled);

  const isSqlRunning =
    runMutation.isPending ||
    (!agentMutation.isPending && !!queryId && !sqlStatusSettled);

  // Backend message for a rejected run (4xx/5xx, e.g. "Only SELECT queries
  // are allowed") - rendered as an explicit panel in the results area, not
  // just a toast. Scoped to the SQL surface; the chat surface reports agent
  // failures inline in the thread.
  const sqlRunError =
    activeSurface === "sql" && runMutation.isError
      ? runMutation.error instanceof Error
        ? runMutation.error.message
        : "Failed to run query"
      : null;

  // The backend's `error` field from GET /intelligence/query/{id}/status when
  // the run reaches `failed` - shown verbatim.
  const statusFailureDetail =
    typeof statusQuery.data?.error === "string" &&
    statusQuery.data.error.trim().length > 0
      ? statusQuery.data.error
      : null;

  // Inline validation feedback for the SQL editor (invalid SQL or a rejected
  // validate call) - the toast alone disappears too quickly.
  const validationIssue = validateMutation.isError
    ? validateMutation.error instanceof Error
      ? validateMutation.error.message
      : "Failed to validate query"
    : validateMutation.data && validateMutation.data.valid !== true
      ? (Array.isArray(validateMutation.data.suggestions)
          ? validateMutation.data.suggestions
              .filter((s) => s.trim().length > 0)
              .join(" ")
          : "") || "Query needs a tweak before it can run."
      : null;

  const rows = useMemo(
    () => toRunRows(resultsQuery.data?.rows, latestRunData?.rows),
    [latestRunData?.rows, resultsQuery.data?.rows]
  );

  const columns = useMemo(
    () => toRunColumnKeys(latestRunData?.columns, rows),
    [latestRunData?.columns, rows]
  );

  // Map column key → friendly header label from the backend column metadata.
  const columnLabels = useMemo(
    () => toRunColumnLabels(latestRunData?.columns),
    [latestRunData?.columns]
  );

  const totalRows =
    typeof resultsQuery.data?.total === "number"
      ? resultsQuery.data.total
      : typeof latestRunData?.totalRows === "number"
        ? latestRunData.totalRows
        : 0;

  const pageCount = Math.max(1, Math.ceil(Math.max(0, totalRows) / limit));

  const starters = useMemo(
    () => startersQuery.data?.items ?? [],
    [startersQuery.data?.items]
  );
  const suggestionItems = useMemo(
    () => suggestionsMutation.data?.suggestions ?? [],
    [suggestionsMutation.data?.suggestions]
  );
  const reasoningTimeline = useMemo(() => {
    // Live steps from the agent stream take precedence.
    if (streamActivity.length > 0) return streamActivity.slice(-12);
    // No live events. Only show the generic scripted progress once we've
    // actually fallen back to the durable query (stream failed). At the very
    // start of a run, show nothing and let the "Thinking" pulse convey activity
    // until the agent's real steps stream in - so the thinking never looks
    // canned or pre-baked.
    return streamFallbackUsed
      ? getFallbackReasoningActivity(true, lastSubmittedChatPrompt)
      : [];
  }, [streamActivity, streamFallbackUsed, lastSubmittedChatPrompt]);

  // The recommended follow-up attaches only to the most recent answer, so the
  // thread does not accumulate stale suggestions on every past turn.
  const lastAssistantMessage = useMemo(() => {
    for (let i = chatMessages.length - 1; i >= 0; i -= 1) {
      if (chatMessages[i].role === "assistant") return chatMessages[i];
    }
    return undefined;
  }, [chatMessages]);

  // A single suggested follow-up for the latest answer, shown as grey ghost text
  // in the input that Tab fills in. Null while a run is in flight or on an error.
  const suggestedNext = useMemo<NextStep | null>(() => {
    if (!lastAssistantMessage || agentMutation.isPending) return null;
    if (lastAssistantMessage.kind === "error") return null;
    return buildNextSteps(lastAssistantMessage)[0] ?? null;
  }, [lastAssistantMessage, agentMutation.isPending]);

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

  useEffect(() => {
    if (!queryId) return;
    setSelectedRows([]);
  }, [queryId]);

  const toggleRowSelection = useCallback((id: string) => {
    setSelectedRows((prev) =>
      prev.includes(id) ? prev.filter((r) => r !== id) : [...prev, id]
    );
  }, []);

  const toggleAllRows = useCallback(() => {
    if (selectedRows.length === rows.length) {
      setSelectedRows([]);
    } else {
      setSelectedRows(rows.map((_r, i) => String(i)));
    }
  }, [rows, selectedRows.length]);

  const openNameDialog = useCallback(
    (kind: "report" | "segment" | "campaign") => {
      setNameDialogKind(kind);
      setNameDialogValue("");
      setNameDialogOpen(true);
    },
    []
  );

  // Stable handlers for the (memoized) results table so editor keystrokes
  // don't re-render it.
  const clearSelection = useCallback(() => setSelectedRows([]), []);
  const goPrevPage = useCallback(() => setPage((p) => Math.max(1, p - 1)), []);
  const goNextPage = useCallback(
    () => setPage((p) => Math.min(pageCount, p + 1)),
    [pageCount]
  );
  const handleSaveReport = useCallback(
    () => openNameDialog("report"),
    [openNameDialog]
  );
  const handleCreateSegment = useCallback(
    () => openNameDialog("segment"),
    [openNameDialog]
  );
  const handleCreateCampaign = useCallback(
    () => openNameDialog("campaign"),
    [openNameDialog]
  );
  const handleEmailRow = useCallback(
    (email: string) => openEmailComposer({ email }),
    [openEmailComposer]
  );

  const submitNameDialog = useCallback(() => {
    if (nameDialogKind === "campaign") {
      setNameDialogOpen(false);
      createCampaignMutation.mutate(nameDialogValue.trim());
      return;
    }
    const trimmed = nameDialogValue.trim();
    if (trimmed.length === 0) {
      toast.error("Name is required");
      return;
    }
    setNameDialogOpen(false);
    if (nameDialogKind === "report") {
      saveReportMutation.mutate(trimmed);
      return;
    }
    createSegmentMutation.mutate(trimmed);
  }, [
    createCampaignMutation,
    createSegmentMutation,
    nameDialogKind,
    nameDialogValue,
    saveReportMutation,
  ]);

  const loadSqlIntoEditor = useCallback(
    (nextQuery: string, suggestionId?: string) => {
      if (suggestionId) {
        setActiveSuggestionId(suggestionId);
        intelligenceService.trackQuerySuggestion(suggestionId, {
          selected: true,
          metadata: { source: "query-helper" },
        });
      }
      setSqlQuery(nextQuery);
      setQueryId(null);
      setHasRunQuery(false);
      setPage(1);
      setSelectedRows([]);
      validateMutation.reset();
      runMutation.reset();
      agentMutation.reset();
      setStreamActivity([]);
      setStreamFallbackUsed(false);
    },
    [agentMutation, runMutation, validateMutation]
  );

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
            onClick={() => {
              sqlPollStartedAtRef.current = Date.now();
              setSqlPollTimedOut(false);
              statusQuery.refetch().catch(() => undefined);
            }}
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
                      {agentMutation.isPending ? (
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
                        onClick={() => setAttachment(null)}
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
                          if (agentMutation.isPending) return;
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
                      aria-label={agentMutation.isPending ? "Stop" : "Send"}
                      title={agentMutation.isPending ? "Stop" : "Send"}
                      onClick={() =>
                        agentMutation.isPending
                          ? stopAgentRun()
                          : submitChatPrompt(chatPrompt)
                      }
                      disabled={
                        !agentMutation.isPending &&
                        chatPrompt.trim().length === 0 &&
                        !attachment
                      }
                      className={
                        agentMutation.isPending
                          ? "h-11 w-11 shrink-0 rounded-full bg-foreground/10 p-0 text-foreground transition-all hover:bg-foreground/20"
                          : "h-11 w-11 shrink-0 rounded-full bg-primary text-primary-foreground p-0 shadow-[0_14px_34px_-16px_color-mix(in_srgb,var(--primary)_90%,transparent)] transition-all hover:shadow-[0_18px_40px_-14px_var(--primary)]"
                      }
                    >
                      {agentMutation.isPending ? (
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
