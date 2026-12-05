"use client";

import { useCallback } from "react";

import { ChatSurface } from "./chat/chat-surface";
import { NameDialog } from "./dialogs/name-dialog";
import { SegmentResultDialog } from "./dialogs/segment-result-dialog";
import { SqlSurface } from "./sql/sql-surface";
import { DEFAULT_QUERY_SCOPE } from "@/features/intelligence/constants/query";
import { useQueryConversions } from "@/features/intelligence/hooks/use-query-conversions";
import { useQuerySurface } from "@/features/intelligence/hooks/use-query-surface";
import { useSqlRun } from "@/features/intelligence/hooks/use-sql-run";
import { getChainCoverageLabel } from "@/features/intelligence/utils/query/chain-coverage";

const CHAIN_COVERAGE_LABEL = getChainCoverageLabel(DEFAULT_QUERY_SCOPE.chains);

interface QueryTabProps {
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

/**
 * Chat or SQL, picked by `?tab=`. Holds only what both surfaces share (scope,
 * the SQL run, the report/segment/campaign conversions and their dialogs); the
 * chat's own state lives in ChatSurface so it never re-renders this.
 */
export function QueryTab({
  openEmailComposer,
  setActiveTab,
  historyOpen,
  onHistoryOpenChange,
  initialQueryId,
  initialSql,
  initialChatPrompt,
  autoAsk,
  className,
}: QueryTabProps) {
  const [surface] = useQuerySurface();
  const sql = useSqlRun({
    initialSql,
    initialQueryId,
    activeSurface: surface,
  });
  const conversions = useQueryConversions({
    queryId: sql.queryId,
    trackSuggestionInteraction: sql.trackSuggestionInteraction,
    setActiveTab,
  });

  const handleEmailRow = useCallback(
    (email: string) => openEmailComposer({ email }),
    [openEmailComposer]
  );
  const { setSegmentResult } = conversions;
  const closeSegmentResult = useCallback(
    () => setSegmentResult(null),
    [setSegmentResult]
  );

  return (
    <div className={className ?? "space-y-4"}>
      {/* Both surfaces stay mounted and the inactive one is hidden, so the chat
          conversation (and the SQL editor) survive switching. `contents` keeps
          the wrappers out of the layout; the `hidden` attribute wins over it. */}
      <div hidden={surface !== "chat"} className="contents">
        <ChatSurface
          scope={DEFAULT_QUERY_SCOPE}
          chainCoverageLabel={CHAIN_COVERAGE_LABEL}
          sql={sql}
          conversions={conversions}
          onEmail={handleEmailRow}
          initialChatPrompt={initialChatPrompt}
          autoAsk={surface === "chat" ? autoAsk : undefined}
          historyOpen={historyOpen}
          onHistoryOpenChange={onHistoryOpenChange}
          className={className}
        />
      </div>
      <div hidden={surface !== "sql"} className="space-y-4">
        <SqlSurface
          scope={DEFAULT_QUERY_SCOPE}
          sql={sql}
          conversions={conversions}
          onEmail={handleEmailRow}
        />
      </div>

      <NameDialog
        open={conversions.nameDialogOpen}
        onOpenChange={conversions.setNameDialogOpen}
        kind={conversions.nameDialogKind}
        value={conversions.nameDialogValue}
        onValueChange={conversions.setNameDialogValue}
        onSubmit={conversions.submitNameDialog}
      />
      <SegmentResultDialog
        result={conversions.segmentResult}
        onClose={closeSegmentResult}
        setActiveTab={setActiveTab}
      />
    </div>
  );
}
