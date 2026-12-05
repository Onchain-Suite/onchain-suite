import { useCallback, useMemo } from "react";

import { cn } from "@/lib/utils";

import { HistoryView } from "../history-view";
import { SqlOutcome } from "../sql/sql-outcome";
import { ChatComposer } from "./chat-composer";
import { ChatEmptyState } from "./chat-empty-state";
import { ChatThread } from "./chat-thread";
import { HistoryResultPanel } from "./history-result-panel";
import { StreamingPanel } from "./streaming-panel";
import { useAgentRun } from "@/features/intelligence/hooks/use-agent-run";
import { useAutoAsk } from "@/features/intelligence/hooks/use-auto-ask";
import { useChatSession } from "@/features/intelligence/hooks/use-chat-session";
import type { UseQueryConversionsResult } from "@/features/intelligence/hooks/use-query-conversions";
import type { UseSqlRunResult } from "@/features/intelligence/hooks/use-sql-run";
import { useChatPromptStore } from "@/features/intelligence/stores/chat-prompt.store";
import type {
  ConversionBindings,
  ConversionKind,
  QueryScope,
} from "@/features/intelligence/types/query";
import type { QueryHistoryItem } from "@/features/intelligence/utils/query-history";
import { toQueryHistoryItems } from "@/features/intelligence/utils/query-history";

interface ChatSurfaceProps {
  scope: QueryScope;
  chainCoverageLabel: string;
  sql: UseSqlRunResult;
  conversions: UseQueryConversionsResult;
  onEmail: (email: string) => void;
  /** Seeds the composer on mount (Reports tab "Open"). */
  initialChatPrompt?: string;
  /** A question to send as soon as the chat opens (⌘K "Ask Intelligence"). */
  autoAsk?: string;
  /** Controlled history-panel disclosure; internal state is used when omitted. */
  historyOpen?: boolean;
  onHistoryOpenChange?: (open: boolean) => void;
  /** Fill classes: the message list scrolls inside a fixed viewport instead of growing the page. */
  className?: string;
}

/**
 * The agent chat. Wires the run, session and conversion hooks and composes the
 * thread, streaming panel and composer. Composer text, message rendering and
 * the streaming answer each live in their own memoized subtree, so none of
 * them re-renders for another's updates.
 */
export function ChatSurface({
  scope,
  chainCoverageLabel,
  sql,
  conversions,
  onEmail,
  initialChatPrompt,
  autoAsk,
  historyOpen: controlledHistoryOpen,
  onHistoryOpenChange,
  className,
}: ChatSurfaceProps) {
  const agent = useAgentRun({ scope, onQueryResolved: sql.openQueryResult });
  const chat = useChatSession({
    initialChatPrompt,
    controlledHistoryOpen,
    onHistoryOpenChange,
    chatMessages: agent.chatMessages,
    agentPending: agent.isPending,
    submitAgent: agent.submit,
  });
  useAutoAsk(autoAsk, chat.submitChatPrompt);

  const { setQueryId, setHasRunQuery, setSqlQuery } = sql;
  const { setSegmentWallets, openNameDialog } = conversions;
  const { setHistoryOpen } = chat;

  const onConvert = useCallback(
    (kind: ConversionKind, queryId: string | null, wallets: string[]) => {
      setQueryId(queryId);
      setSegmentWallets(wallets);
      openNameDialog(kind);
    },
    [setQueryId, setSegmentWallets, openNameDialog]
  );
  const reportPending = conversions.saveReportMutation.isPending;
  const segmentPending = conversions.createSegmentMutation.isPending;
  const campaignPending = conversions.createCampaignMutation.isPending;
  const conversionBindings = useMemo<ConversionBindings>(
    () => ({ onConvert, reportPending, segmentPending, campaignPending }),
    [onConvert, reportPending, segmentPending, campaignPending]
  );

  const historyData = chat.historyQuery.data;
  const historyItems = useMemo(
    () => toQueryHistoryItems(historyData ?? []),
    [historyData]
  );
  const closeHistory = useCallback(
    () => setHistoryOpen(false),
    [setHistoryOpen]
  );
  const handleHistorySelect = useCallback(
    (item: QueryHistoryItem) => {
      if (item.isAgent) {
        // Agent runs are conversational - drop back into the chat composer
        // with the prompt reloaded.
        useChatPromptStore.getState().setPrompt(item.q);
        setHistoryOpen(false);
      } else {
        // SQL runs stay in History and open their result here.
        setSqlQuery(item.q);
        setQueryId(item.qid);
        setHasRunQuery(true);
      }
    },
    [setHistoryOpen, setSqlQuery, setQueryId, setHasRunQuery]
  );
  const backToHistory = useCallback(
    () => setHasRunQuery(false),
    [setHasRunQuery]
  );
  const closeResult = useCallback(() => {
    setHasRunQuery(false);
    setHistoryOpen(false);
  }, [setHasRunQuery, setHistoryOpen]);

  // With a fill className the card stretches to its parent and the message
  // list scrolls inside a fixed viewport (ChatGPT style). Without it (tests)
  // it keeps a sensible min-height and flows normally.
  const chatFill = Boolean(className);

  if (chat.historyOpen) {
    return sql.hasRunQuery ? (
      <HistoryResultPanel
        chatFill={chatFill}
        onBack={backToHistory}
        onClose={closeResult}
      >
        <SqlOutcome
          sql={sql}
          conversions={conversions}
          agentPending={agent.isPending}
          onEmail={onEmail}
        />
      </HistoryResultPanel>
    ) : (
      <HistoryView
        items={historyItems}
        chatFill={chatFill}
        onClose={closeHistory}
        onSelect={handleHistorySelect}
      />
    );
  }

  return (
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
            {agent.chatMessages.length > 0 ? (
              <>
                <ChatThread
                  messages={agent.chatMessages}
                  chainCoverageLabel={chainCoverageLabel}
                  conversions={conversionBindings}
                />
                <StreamingPanel
                  pending={agent.isPending}
                  steps={agent.reasoningTimeline}
                  recovering={agent.streamFallbackUsed}
                  answerPreview={agent.streamingAnswer}
                />
              </>
            ) : (
              <ChatEmptyState onPick={chat.submitChatPrompt} />
            )}
            <div ref={chat.chatThreadEndRef} />
          </div>
        </div>

        <ChatComposer
          agentPending={agent.isPending}
          onSubmit={chat.submitChatPrompt}
          onStop={agent.stop}
          suggestedNext={chat.suggestedNext}
          attachment={chat.attachment}
          attachmentUploading={chat.attachmentUploading}
          onClearAttachment={chat.clearAttachment}
          fileInputRef={chat.fileInputRef}
          onFileSelected={chat.handleFileSelected}
        />
      </div>
    </div>
  );
}
