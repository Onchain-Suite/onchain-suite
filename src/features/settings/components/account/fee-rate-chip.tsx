import { feeRateChipLabel } from "@/settings/utils/fee-rate-label";

interface FeeRateChipProps {
  feeBps: number | undefined;
  onEdit: () => void;
}

/** Read-only fee rate on a saved contract; clicking it opens the editor. */
export function FeeRateChip({ feeBps, onEdit }: FeeRateChipProps) {
  return (
    <button
      type="button"
      onClick={onEdit}
      className="mt-1 rounded-full border border-border/70 px-2 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
    >
      {feeRateChipLabel(feeBps)}
    </button>
  );
}
