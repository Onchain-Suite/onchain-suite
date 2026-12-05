import type { FunnelWideProps } from "@/website/components/retention-playbook/sketch/diagrams/funnel-wide";
import {
  Ink,
  Svg,
  Words,
} from "@/website/components/retention-playbook/sketch/diagrams/primitives";
import { NARROW } from "@/website/constants/sketch-diagrams";
import { roughRect, wrapLines } from "@/website/utils/sketch";

export function FunnelNarrow({ stages, rand }: FunnelWideProps) {
  const n = stages.length;
  const bh = 40;
  const centre = NARROW / 2;
  const maxW = 320;
  const minW = 150;
  const step = n > 1 ? (maxW - minW) / (n - 1) : 0;
  let y = 8;
  const rows = stages.map((st, i) => {
    const lines = wrapLines(st.note, 44);
    const row = { st, w: maxW - i * step, y, lines };
    y += bh + 8 + lines.length * 15 + 12;
    return row;
  });
  return (
    <Svg w={NARROW} h={y - 4} wide={false}>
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
            size={19}
            i={i}
          />
          <Words
            x={centre}
            y={row.y + bh + 18}
            lines={row.lines}
            size={13}
            i={i}
            soft
          />
        </g>
      ))}
    </Svg>
  );
}
