import type { DiscoveredContract } from "@/automation/contracts";
import {
  buildDiscoveredPatch,
  discoveredCopy,
} from "@/automation/utils/onchain-trigger";

export interface DiscoveredContractsProps {
  discovered: DiscoveredContract[];
  onChange: (patch: Record<string, unknown>) => void;
}

/**
 * Contracts found ON CHAIN that the user has not saved. Co-occurrence is not
 * causation, so the count is stated rather than turned into a label.
 */
export function DiscoveredContracts({
  discovered,
  onChange,
}: DiscoveredContractsProps) {
  return (
    <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-3">
      <p className="text-[11px] leading-5 text-muted-foreground">
        Nothing you&rsquo;ve saved emits this event, but transactions involving
        this contract do emit it elsewhere:
      </p>
      {discovered.map((d) => (
        <button
          key={d.address}
          type="button"
          onClick={() => onChange(buildDiscoveredPatch(d))}
          className="flex w-full items-start justify-between gap-3 rounded-lg border border-border bg-background px-3 py-2 text-left transition-colors hover:bg-muted"
        >
          <span className="min-w-0">
            <span className="block font-mono text-xs text-foreground">
              {d.address}
            </span>
            <span className="block text-[11px] leading-5 text-muted-foreground">
              {discoveredCopy(d)}
            </span>
          </span>
          <span className="shrink-0 text-[11px] font-medium text-link">
            Use this
          </span>
        </button>
      ))}
      <p className="text-[11px] leading-5 text-muted-foreground">
        Found on chain, not from your saved contracts. Worth adding it in
        Settings if it&rsquo;s the one you want.
      </p>
    </div>
  );
}
