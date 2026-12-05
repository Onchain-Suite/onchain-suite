import {
  Ink,
  Svg,
  Words,
} from "@/website/components/retention-playbook/sketch/diagrams/primitives";
import type { TimelinePoint } from "@/website/components/retention-playbook/sketch/diagrams/types";
import { WIDE } from "@/website/constants/sketch-diagrams";
import {
  type Rand,
  roughArrow,
  roughLine,
  wrapLines,
} from "@/website/utils/sketch";

export interface TimelineWideProps {
  points: TimelinePoint[];
  rand: Rand;
}

/** A dated line: when above each tick, what happened below. */
export function TimelineWide({ points, rand }: TimelineWideProps) {
  const x0 = 24;
  const x1 = WIDE - 24;
  const lineY = 44;
  const n = points.length;
  const step = n > 1 ? (x1 - x0 - 40) / (n - 1) : 0;
  const xs = points.map((_, i) => (n > 1 ? x0 + 20 + i * step : WIDE / 2));
  // A label may use 80% of the gap between ticks, at the hand font's real
  // width (about 7.6px a character at size 16), so neighbours never touch.
  const chars = Math.max(10, Math.floor(((n > 1 ? step : 300) * 0.8) / 7.6));
  const labels = points.map((p) => wrapLines(p.label, chars));
  // Each label is centred on its tick, but kept inside the drawing: the first
  // and last ticks sit 44px from the edges, closer than half a long label.
  // The hand font runs about 7.6px a character at size 16.
  const labelXs = labels.map((lines, i) => {
    const half = (Math.max(...lines.map((l) => l.length)) * 7.6) / 2 + 4;
    return Math.min(Math.max(xs[i], half), WIDE - half);
  });
  const h = lineY + 34 + Math.max(...labels.map((l) => l.length)) * 17 + 8;
  return (
    <Svg w={WIDE} h={h} wide>
      <Ink d={roughArrow(x0, lineY, x1, lineY, rand)} i={0} />
      {points.map((p, i) => (
        <g key={`${p.when}-${p.label}`}>
          <Ink
            d={roughLine(xs[i], lineY - 8, xs[i], lineY + 8, rand, 0.8)}
            i={i + 1}
          />
          <Words
            x={xs[i]}
            y={lineY - 16}
            lines={[p.when]}
            size={19}
            i={i + 1}
          />
          <Words
            x={labelXs[i]}
            y={lineY + 32}
            lines={labels[i]}
            size={16}
            i={i + 1}
            soft
          />
        </g>
      ))}
    </Svg>
  );
}
