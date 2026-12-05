import {
  Ink,
  Svg,
  Words,
} from "@/website/components/retention-playbook/sketch/diagrams/primitives";
import type { TimelineWideProps } from "@/website/components/retention-playbook/sketch/diagrams/timeline-wide";
import { NARROW } from "@/website/constants/sketch-diagrams";
import { roughArrow, roughLine, wrapLines } from "@/website/utils/sketch";

export function TimelineNarrow({ points, rand }: TimelineWideProps) {
  const lx = 16;
  let y = 14;
  const rows = points.map((p) => {
    const lines = wrapLines(p.label, 30);
    const row = { p, lines, y };
    y += 26 + lines.length * 17 + 18;
    return row;
  });
  const h = y;
  return (
    <Svg w={NARROW} h={h} wide={false}>
      <Ink d={roughArrow(lx, 6, lx, h - 6, rand)} i={0} />
      {rows.map((row, i) => (
        <g key={`${row.p.when}-${row.p.label}`}>
          <Ink
            d={roughLine(lx - 7, row.y + 2, lx + 7, row.y + 2, rand, 0.8)}
            i={i + 1}
          />
          <Words
            x={lx + 20}
            y={row.y + 8}
            lines={[row.p.when]}
            size={19}
            i={i + 1}
            anchor="start"
          />
          <Words
            x={lx + 20}
            y={row.y + 30}
            lines={row.lines}
            size={16}
            i={i + 1}
            anchor="start"
            soft
          />
        </g>
      ))}
    </Svg>
  );
}
