import {
  Ink,
  Svg,
  Words,
} from "@/website/components/retention-playbook/sketch/diagrams/primitives";
import type { Item } from "@/website/components/retention-playbook/sketch/diagrams/types";
import { WIDE } from "@/website/constants/sketch-diagrams";
import {
  type Rand,
  roughArrow,
  roughRect,
  wrapLines,
} from "@/website/utils/sketch";

export interface BoxesWideProps {
  items: Item[];
  rand: Rand;
}

/** Boxes left to right with arrows between, notes under each box. */
export function BoxesWide({ items, rand }: BoxesWideProps) {
  const pad = 12;
  const gap = 26;
  const top = 14;
  const bh = 58;
  const n = items.length;
  const bw = (WIDE - pad * 2 - gap * (n - 1)) / n;
  // The hand font runs up to about 11px a character at size 21.
  const labels = items.map((it) => wrapLines(it.label, Math.floor(bw / 11)));
  const notes = items.map((it) =>
    it.note ? wrapLines(it.note, Math.floor(bw / 6.8)) : []
  );
  const maxNote = Math.max(0, ...notes.map((l) => l.length));
  const h = top + bh + (maxNote ? 30 + maxNote * 17 : 0) + 10;
  return (
    <Svg w={WIDE} h={h} wide>
      {items.map((it, i) => {
        const x = pad + i * (bw + gap);
        const ly = top + bh / 2 + 7 - (labels[i].length - 1) * 11;
        return (
          <g key={it.label}>
            <Ink d={roughRect(x, top, bw, bh, rand)} i={i * 2} tone={it.tone} />
            <Words
              x={x + bw / 2}
              y={ly}
              lines={labels[i]}
              size={21}
              i={i * 2}
            />
            {notes[i].length > 0 && (
              <Words
                x={x + bw / 2}
                y={top + bh + 28}
                lines={notes[i]}
                size={16}
                i={i * 2 + 1}
                soft
              />
            )}
            {i < n - 1 && (
              <Ink
                d={roughArrow(
                  x + bw + 5,
                  top + bh / 2,
                  x + bw + gap - 5,
                  top + bh / 2,
                  rand
                )}
                i={i * 2 + 1}
              />
            )}
          </g>
        );
      })}
    </Svg>
  );
}
