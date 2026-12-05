import { Attachment01Icon } from "@hugeicons/core-free-icons";
import { memo, useMemo } from "react";

import { Icon, MarkdownLite } from "@/components/common";

import { ChatResultCard } from "../chat-result-card";
import { ConversionActions } from "./conversion-actions";
import { ErrorReportCard } from "./error-report-card";
import { StructuredResult } from "./structured-result";
import type {
  ChatMessage as ChatMessageData,
  ConversionBindings,
} from "@/features/intelligence/types/query";
import { extractWalletsFromMessage } from "@/features/intelligence/utils/query/next-steps";
import {
  deriveChatChartSeries,
  describeStructuredAnswer,
} from "@/features/intelligence/utils/query/result-shaping";

interface ChatMessageProps {
  message: ChatMessageData;
  chainCoverageLabel: string;
  conversions: ConversionBindings;
}

/**
 * One turn of the thread. Memoized on the message object, so typing in the
 * composer or streaming tokens never re-render it; its derived table, chart
 * series and wallets are computed once per message.
 */
export const ChatMessage = memo(function ChatMessage({
  message,
  chainCoverageLabel,
  conversions,
}: ChatMessageProps) {
  const answer = useMemo(() => {
    const structured = message.structuredResult;
    if (!structured) return null;
    return {
      structured,
      view: describeStructuredAnswer(structured, message.content),
      series: deriveChatChartSeries(structured),
      wallets: extractWalletsFromMessage(message),
    };
  }, [message]);

  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[78%] rounded-[14px_14px_4px_14px] border border-primary/30 bg-primary px-4 py-3 text-sm text-primary-foreground shadow-[0_22px_60px_-28px_color-mix(in_srgb,var(--primary)_70%,transparent)]">
          <div className="leading-6">{message.content}</div>
          {message.attachmentName ? (
            <div className="mt-2 flex items-center gap-1.5 border-t border-primary-foreground/20 pt-2 text-xs text-primary-foreground/80">
              <Icon icon={Attachment01Icon} className="h-3.5 w-3.5" />
              <span className="max-w-[220px] truncate">
                {message.attachmentName}
              </span>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  // Full actions when there's a stored query; a segment-only action when the
  // answer just has wallets (no queryId).
  const showConversions =
    answer !== null &&
    (Boolean(message.queryReady) || answer.wallets.length > 0);

  return (
    <div className="w-full">
      <div className="space-y-5">
        {answer ? (
          <div className="space-y-4">
            {!answer.view.genericKind ? (
              <div className="text-sm font-medium text-foreground">
                {answer.view.title}
              </div>
            ) : null}
            {answer.view.prose.length > 0 ? (
              <MarkdownLite
                text={answer.view.prose}
                className="text-sm text-foreground/90"
              />
            ) : null}
            {answer.view.showTable ? (
              <ChatResultCard
                tableContent={
                  <StructuredResult
                    result={answer.structured}
                    chainCoverageLabel={chainCoverageLabel}
                  />
                }
                series={answer.series}
              />
            ) : null}
            {answer.view.showFallback ? (
              <p className="text-sm text-muted-foreground">
                I ran that but there was nothing to show. Try rephrasing or
                adding a bit more detail.
              </p>
            ) : null}
            {showConversions ? (
              <ConversionActions
                queryId={message.queryReady ? message.queryId : undefined}
                wallets={answer.wallets}
                conversions={conversions}
              />
            ) : null}
          </div>
        ) : message.content.trim().length > 0 ? (
          <MarkdownLite
            text={message.content}
            className="text-sm leading-6 text-foreground/90"
            copyable
          />
        ) : message.kind === "error" ? null : (
          <p className="text-sm text-muted-foreground">
            I didn&apos;t get a response for that. Please try again.
          </p>
        )}

        {message.kind === "error" && message.errorReport ? (
          <ErrorReportCard report={message.errorReport} />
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
  );
});
