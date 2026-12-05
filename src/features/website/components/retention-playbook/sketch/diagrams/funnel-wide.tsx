import {
  Ink,
  Svg,
  Words,
} from "@/website/components/retention-playbook/sketch/diagrams/primitives";
import type { FunnelStage } from "@/website/components/retention-playbook/sketch/diagrams/types";
import { WIDE } from "@/website/constants/sketch-diagrams";
import { type Rand, roughRect, wrapLines } from "@/website/utils/sketch";

export interface FunnelWideProps {
  stages: FunnelStage[];
  rand: Rand;
}

/** Bars that narrow from top to bottom, each with its note beside it. */
export function FunnelWide({ stages, rand }: FunnelWideProps) {
  const n = stages.length;
  const bh = 46;
  const gap = 12;
  const top = 10;
  const centre = 280;
  const maxW = 520;
  const minW = 240;
  const step = n > 1 ? (maxW - minW) / (n - 1) : 0;
  const noteX = centre + maxW / 2 + 16;
  const notes = stages.map((st) => wrapLines(st.note, 25));
  let y = top;
  const rows = stages.map((st, i) => {
    const w = maxW - i * step;
    const h = Math.max(bh, notes[i].length * 16 + 6);
    const row = { st, w, y, h, lines: notes[i] };
    y += h + gap;
    return row;
  });
  return (
    <Svg w={WIDE} h={y - gap + 8} wide>
      {rows.map((row, i) => (
        <g key={row.st.label}>
          <Ink
            d={roughRect(centre - row.w / 2, row.y, row.w, bh, rand)}
            i={i}
            tone={row.st.tone}
          />
          <Words
            x={centre}
            y={row.y + bh / 2 + 7}
            lines={[row.st.label]}
            size={20}
            i={i}
          />
          <Words
            x={noteX}
            y={row.y + 20}
            lines={row.lines}
            size={15}
            i={i}
            anchor="start"
            soft
          />
        </g>
      ))}
    </Svg>
  );
}
