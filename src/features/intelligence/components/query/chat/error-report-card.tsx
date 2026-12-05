import { Copy01Icon } from "@hugeicons/core-free-icons";
import { toast } from "sonner";

import { Icon } from "@/components/common";

import type { AgentFailureReport } from "@/features/intelligence/types/query";
import { formatAgentFailureReport } from "@/features/intelligence/utils/query/agent-failure";

interface ErrorReportCardProps {
  report: AgentFailureReport;
}

/** The copyable bug report under a failed agent answer. */
export function ErrorReportCard({ report }: ErrorReportCardProps) {
  return (
    <div className="rounded-[24px] border border-error/20 bg-error-bg p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="text-[11px] uppercase tracking-[0.16em] text-error">
          Bug report
        </div>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard
              .writeText(formatAgentFailureReport(report))
              .catch(() => {
                // Copy failure should not block the visible bug report.
              });
            toast.success("Bug details copied");
          }}
          className="inline-flex items-center gap-1 rounded-full border border-error/20 bg-error-bg px-2.5 py-1 text-[11px] font-medium text-error transition-colors hover:bg-error/15"
        >
          <Icon icon={Copy01Icon} className="h-3.5 w-3.5" />
          Copy
        </button>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <div className="text-[11px] uppercase tracking-[0.14em] text-error">
            Status
          </div>
          <div className="mt-1 text-sm text-error">
            {report.statusCode ?? "Unknown"}
          </div>
        </div>
        <div>
          <div className="text-[11px] uppercase tracking-[0.14em] text-error">
            Time
          </div>
          <div className="mt-1 text-sm text-error">{report.at}</div>
        </div>
        {report.requestId ? (
          <div>
            <div className="text-[11px] uppercase tracking-[0.14em] text-error">
              Request ID
            </div>
            <div className="mt-1 break-all font-mono text-xs text-error">
              {report.requestId}
            </div>
          </div>
        ) : null}
        {report.conversationId ? (
          <div>
            <div className="text-[11px] uppercase tracking-[0.14em] text-error">
              Conversation ID
            </div>
            <div className="mt-1 break-all font-mono text-xs text-error">
              {report.conversationId}
            </div>
          </div>
        ) : null}
      </div>
      <div className="mt-3">
        <div className="text-[11px] uppercase tracking-[0.14em] text-error">
          Failure
        </div>
        <div className="mt-1 text-sm leading-6 text-error">
          {report.message}
        </div>
      </div>
    </div>
  );
}
