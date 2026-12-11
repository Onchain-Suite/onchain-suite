import type { ComponentProps } from "react";

import { ChartLegendContent } from "@/components/ui/chart";

type LegendItems = ComponentProps<typeof ChartLegendContent>["payload"];

/** A fine diagonal hatch over a series colour, as in the ReUI donut and ring blocks. */

export const hatchId = (uid: string, key: string) => `${uid}-${key}`;

export const hatchFill = (uid: string, key: string) =>
  `url(#${hatchId(uid, key)})`;

export interface HatchPatternsProps {
  uid: string;
  keys: string[];
}

/** One hatched pattern per series key, in that key's `--color-<key>`. */
export function HatchPatterns({ uid, keys }: HatchPatternsProps) {
  return (
    <defs>
      {keys.map((key) => (
        <pattern
          key={key}
          id={hatchId(uid, key)}
          width={4}
          height={4}
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width={4} height={4} fill={`var(--color-${key})`} />
          <rect width={1} height={4} fill="var(--card)" fillOpacity={0.2} />
        </pattern>
      ))}
    </defs>
  );
}

export interface LegendEntry {
  key: string;
  label: string;
}

/**
 * Legend items with a flat swatch. The default legend reads each mark's fill,
 * which is a pattern url here and draws no colour.
 */
const legendPayload = (entries: LegendEntry[]) =>
  entries.map((e) => ({
    value: e.label,
    type: "square" as const,
    color: `var(--color-${e.key})`,
    graphicalItemId: e.key,
    payload: { key: e.key },
  }));

/**
 * `ChartLegend`'s `content`: the legend with flat swatches for these entries.
 * The payload type recharts exports for a legend only allows `type: "none"`,
 * which the shadcn legend hides, so the items are cast to it.
 */
export const hatchLegend = (entries: LegendEntry[]) =>
  function HatchLegend() {
    return (
      <ChartLegendContent
        nameKey="key"
        payload={legendPayload(entries) as unknown as LegendItems}
      />
    );
  };
