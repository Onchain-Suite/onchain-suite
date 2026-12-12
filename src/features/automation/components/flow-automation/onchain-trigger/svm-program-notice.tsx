import { memo } from "react";

import { PROPERTY_HINT_CLASS } from "../property-select";
import type { SvmSupport } from "@/automation/utils/builder-catalog";

export interface SvmProgramNoticeProps {
  verdict: Extract<SvmSupport, { supported: true }>;
}

/**
 * Supported on Solana: the program id IS the address, so show which protocol
 * this will watch instead of asking for a contract the user does not have.
 */
export const SvmProgramNotice = memo(function SvmProgramNotice({
  verdict,
}: SvmProgramNoticeProps) {
  return (
    <div className="space-y-1.5 rounded-2xl border border-primary/15 bg-primary/5 p-3.5">
      <div className="text-xs font-medium text-foreground">
        Watching {verdict.programIds.length > 1 ? "programs" : "program"}
      </div>
      <p className="break-all font-mono text-[11px] text-muted-foreground">
        {String(verdict.defaultConfig.contractAddress ?? "")}
      </p>
      {verdict.partial && (
        <p className="text-xs text-warning">
          This protocol spans {verdict.programIds.length} programs and a trigger
          watches one, so add a second trigger for{" "}
          <span className="break-all font-mono">{verdict.programIds[1]}</span>{" "}
          to see all of it.
        </p>
      )}
      <p className={PROPERTY_HINT_CLASS}>Source: {verdict.source}</p>
    </div>
  );
});
