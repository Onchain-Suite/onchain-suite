import {
  Ink,
  Svg,
  Words,
} from "@/website/components/retention-playbook/sketch/diagrams/primitives";
import type { StackWideProps } from "@/website/components/retention-playbook/sketch/diagrams/stack-wide";
import { NARROW } from "@/website/constants/sketch-diagrams";
import { roughRect, wrapLines } from "@/website/utils/sketch";

export function StackNarrow({ layers, rand }: StackWideProps) {
  let y = 8;
  const rows = layers.map((layer) => {
    const notes = wrapLines(layer.note, 34);
    const bh = 34 + notes.length * 17;
    const row = { layer, notes, y, bh };
    y += bh + 8;
    return row;
  });
  return (
    <Svg w={NARROW} h={y} wide={false}>
      {rows.map((row, i) => (
        <g key={row.layer.label}>
          <Ink
            d={roughRect(6, row.y, NARROW - 12, row.bh, rand)}
            i={rows.length - i}
          />
          <Words
            x={18}
            y={row.y + 24}
            lines={[row.layer.label]}
            size={20}
            i={rows.length - i}
            anchor="start"
          />
          <Words
            x={18}
            y={row.y + 44}
            lines={row.notes}
            size={16}
            i={rows.length - i}
            anchor="start"
            soft
          />
        </g>
      ))}
    </Svg>
  );
}
