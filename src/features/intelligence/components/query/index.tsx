"use client";

import { useQuery } from "@tanstack/react-query";
import { useCallback } from "react";

import { ChatSurface } from "./chat/chat-surface";
import { NameDialog } from "./dialogs/name-dialog";
import { SegmentResultDialog } from "./dialogs/segment-result-dialog";
import { SqlSurface } from "./sql/sql-surface";
import { useProtocolScope } from "@/features/intelligence/hooks/use-protocol-scope";
import { useQueryConversions } from "@/features/intelligence/hooks/use-query-conversions";
import { useQuerySurface } from "@/features/intelligence/hooks/use-query-surface";
import { useSqlRun } from "@/features/intelligence/hooks/use-sql-run";
import { intelligenceService } from "@/features/intelligence/intelligence.service";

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
  const { scope, chainCoverageLabel } = useProtocolScope();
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

  // Warms the schema cache for the SQL editor; result read elsewhere via cache.
  const _schemaQuery = useQuery({
    queryKey: ["intelligence", "schema"],
    queryFn: () => intelligenceService.getSchema(),
    retry: false,
    refetchOnWindowFocus: false,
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
      {surface === "chat" ? (
        <ChatSurface
          scope={scope}
          chainCoverageLabel={chainCoverageLabel}
          sql={sql}
          conversions={conversions}
          onEmail={handleEmailRow}
          initialChatPrompt={initialChatPrompt}
          autoAsk={autoAsk}
          historyOpen={historyOpen}
          onHistoryOpenChange={onHistoryOpenChange}
          className={className}
        />
      ) : (
        <SqlSurface
          scope={scope}
          sql={sql}
          conversions={conversions}
          onEmail={handleEmailRow}
        />
      )}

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
