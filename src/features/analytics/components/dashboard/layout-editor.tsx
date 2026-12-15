"use client";

import { Sortable, SortableItem } from "@/components/reui/sortable";

import { LayoutTile } from "./layout-tile";
import { CARD_SPAN_CLASS } from "@/analytics/constants/cards";
import type { ChartSpec } from "@/analytics/contracts";
import { useDashboardLayout } from "@/analytics/stores/dashboard-layout.store";
import { toCardSpan } from "@/analytics/utils/chart-spec";

interface LayoutEditorProps {
  charts: ChartSpec[];
}

/**
 * The dashboard's charts as a sortable grid of tiles, on the same 3-column
 * grid as the page, so a tile's width is the width its chart will have.
 */
export function LayoutEditor({ charts }: LayoutEditorProps) {
  const setOrder = useDashboardLayout((s) => s.setOrder);
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        Drag a card by its handle to reorder it, set how wide it is, or remove
        it. Nothing is saved until you press Done.
      </p>
      <Sortable
        value={charts}
        onValueChange={setOrder}
        getItemValue={(c) => c.id}
        strategy="grid"
        className="an-bento"
      >
        {charts.map((c) => (
          <SortableItem
            key={c.id}
            value={c.id}
            className={CARD_SPAN_CLASS[`${toCardSpan(c.span)}`]}
          >
            <LayoutTile chart={c} />
          </SortableItem>
        ))}
      </Sortable>
    </div>
  );
}
