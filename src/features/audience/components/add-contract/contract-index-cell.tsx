import { ContractIndexPhaseBadge } from "./contract-index-phase-badge";
import type { ContractIndexView } from "@/audience/contracts";
import { formatCount, progressPercent } from "@/audience/utils/contract-index";

/** The Indexing column: phase, events indexed and, while backfilling, progress. */
export function ContractIndexCell({
  index,
}: {
  index: ContractIndexView | null;
}) {
  if (!index) {
    return <span className="text-ink-tertiary">Holders only</span>;
  }
  const percent = progressPercent(index.progress);
  return (
    <span
      className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1"
      title={index.error ?? undefined}
    >
      <ContractIndexPhaseBadge phase={index.phase} />
      <span className="truncate">
        {formatCount(index.eventsIndexed)} event
        {index.eventsIndexed === 1 ? "" : "s"}
        {index.phase === "backfilling" && percent !== null
          ? ` · ${percent}%`
          : ""}
      </span>
    </span>
  );
}
