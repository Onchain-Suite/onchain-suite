import { NoValue } from "@/automation/components/no-value";
import type { StatTile } from "@/automation/utils/stats-view";

interface StatStripProps {
  tiles: StatTile[];
}

/**
 * One hairline-joined strip rather than four floating cards - the numbers are
 * one reading, not four competing ones.
 */
export function StatStrip({ tiles }: StatStripProps) {
  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border/60 lg:grid-cols-4">
      {tiles.map((tile) => (
        <div key={tile.key} className="bg-card px-5 py-5">
          <p className="text-sm text-muted-foreground">{tile.label}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums text-foreground">
            {tile.value ?? <NoValue />}
          </p>
          <p className="mt-1.5 text-xs text-muted-foreground">{tile.hint}</p>
        </div>
      ))}
    </div>
  );
}
