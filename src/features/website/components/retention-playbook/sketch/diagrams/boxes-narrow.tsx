/** The same boxes stacked top to bottom, each note beside its box. */
import type { BoxesWideProps } from "@/website/components/retention-playbook/sketch/diagrams/boxes-wide";
import {
  Ink,
  Svg,
  Words,
} from "@/website/components/retention-playbook/sketch/diagrams/primitives";
import { NARROW } from "@/website/constants/sketch-diagrams";
import { roughArrow, roughRect, wrapLines } from "@/website/utils/sketch";

export function BoxesNarrow({ items, rand }: BoxesWideProps) {
  const bx = 6;
  const bw = 126;
  const noteX = bx + bw + 16;
  const gap = 26;
  let y = 8;
  const rows = items.map((it) => {
    const labels = wrapLines(it.label, 11);
    const notes = it.note ? wrapLines(it.note, 22) : [];
    const bh = Math.max(46, labels.length * 22 + 18);
    const rowH = Math.max(bh, notes.length * 17 + 8);
    const row = { it, labels, notes, bh, y };
    y += rowH + gap;
    return row;
  });
  const h = y - gap + 8;
  return (
    <Svg w={NARROW} h={h} wide={false}>
      {rows.map((row, i) => (
        <g key={row.it.label}>
          <Ink
            d={roughRect(bx, row.y, bw, row.bh, rand)}
            i={i * 2}
            tone={row.it.tone}
          />
          <Words
            x={bx + bw / 2}
            y={row.y + row.bh / 2 + 7 - (row.labels.length - 1) * 11}
            lines={row.labels}
            size={21}
            i={i * 2}
          />
          {row.notes.length > 0 && (
            <Words
              x={noteX}
              y={row.y + 18}
              lines={row.notes}
              size={16}
              i={i * 2 + 1}
              anchor="start"
              soft
            />
          )}
          {i < rows.length - 1 && (
            <Ink
              d={roughArrow(
                bx + bw / 2,
                row.y + row.bh + 4,
                bx + bw / 2,
                rows[i + 1].y - 4,
                rand
              )}
              i={i * 2 + 1}
            />
          )}
        </g>
      ))}
    </Svg>
  );
}
