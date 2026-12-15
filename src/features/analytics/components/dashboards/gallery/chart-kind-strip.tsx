import { Icon } from "@/components/common";

import { CHART_ICON } from "@/analytics/constants/chart-icons";
import type { ChartKind } from "@/analytics/contracts";
import { CHART_LABEL } from "@/analytics/data/metric-catalog";

const MOST = 6;

interface ChartKindStripProps {
  kinds: readonly ChartKind[];
}

/** The kinds of chart a dashboard holds, as a row of small glyphs. */
export function ChartKindStrip({ kinds }: ChartKindStripProps) {
  if (kinds.length === 0) return null;
  const shown = kinds.slice(0, MOST);
  const more = kinds.length - shown.length;
  return (
    <ul
      aria-label="Chart types"
      className="mt-1 flex flex-wrap items-center gap-1.5"
    >
      {shown.map((k) => (
        <li
          key={k}
          title={CHART_LABEL[k]}
          className="flex size-7 items-center justify-center rounded-md border border-border bg-muted/40 text-muted-foreground"
        >
          <Icon icon={CHART_ICON[k]} className="size-4" />
          <span className="sr-only">{CHART_LABEL[k]}</span>
        </li>
      ))}
      {more > 0 ? (
        <li className="text-xs text-muted-foreground">+{more}</li>
      ) : null}
    </ul>
  );
}
