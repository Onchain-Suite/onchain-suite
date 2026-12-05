import {
  Flow,
  Ink,
  Svg,
  Words,
} from "@/website/components/retention-playbook/sketch/diagrams/primitives";
import type {
  HubCentre,
  Spoke,
} from "@/website/components/retention-playbook/sketch/diagrams/types";
import { WIDE } from "@/website/constants/sketch-diagrams";
import { type Rand, roughRect, wrapLines } from "@/website/utils/sketch";

export interface HubWideProps {
  centre: HubCentre;
  spokes: Spoke[];
  rand: Rand;
}

/** The centre in the middle, spokes alternating left and right, notes under each. */
export function HubWide({ centre, spokes, rand }: HubWideProps) {
  const colW = 196;
  const bh = 50;
  const top = 14;
  const cw = 220;
  const ch = 60;
  const cx = (WIDE - cw) / 2;
  const notes = spokes.map((sp) => (sp.note ? wrapLines(sp.note, 25) : []));
  const labels = spokes.map((sp) => wrapLines(sp.label, 17));
  const rowCount = Math.ceil(spokes.length / 2);
  const rowH = Array.from({ length: rowCount }, (_, r) => {
    const lines = Math.max(
      notes[r * 2]?.length ?? 0,
      notes[r * 2 + 1]?.length ?? 0
    );
    return bh + (lines ? 10 + lines * 16 : 0) + 26;
  });
  const ys = rowH.map(
    (_, r) => top + rowH.slice(0, r).reduce((a, b) => a + b, 0)
  );
  const total = top + rowH.reduce((a, b) => a + b, 0) - 14;
  const cy = Math.max(top, total / 2 - ch / 2);
  const cNote = centre.note ? wrapLines(centre.note, 28) : [];
  return (
    <Svg w={WIDE} h={total + (cNote.length ? 6 : 0)} wide>
      <Ink d={roughRect(cx, cy, cw, ch, rand)} i={0} />
      <Words
        x={WIDE / 2}
        y={cy + ch / 2 + 7 - (wrapLines(centre.label, 20).length - 1) * 11}
        lines={wrapLines(centre.label, 20)}
        size={21}
        i={0}
      />
      {cNote.length > 0 && (
        <Words
          x={WIDE / 2}
          y={cy + ch + 20}
          lines={cNote}
          size={15}
          i={0}
          soft
        />
      )}
      {spokes.map((sp, k) => {
        const r = Math.floor(k / 2);
        const isLeft = k % 2 === 0;
        const x = isLeft ? 12 : WIDE - 12 - colW;
        const y = ys[r];
        const edge: [number, number] = isLeft
          ? [x + colW + 4, y + bh / 2]
          : [x - 4, y + bh / 2];
        const centreEdge: [number, number] = isLeft
          ? [cx - 4, cy + ch / 2]
          : [cx + cw + 4, cy + ch / 2];
        return (
          <g key={sp.label}>
            <Ink d={roughRect(x, y, colW, bh, rand)} i={k + 1} tone={sp.tone} />
            <Words
              x={x + colW / 2}
              y={y + bh / 2 + 7 - (labels[k].length - 1) * 11}
              lines={labels[k]}
              size={21}
              i={k + 1}
            />
            {notes[k].length > 0 && (
              <Words
                x={x + colW / 2}
                y={y + bh + 24}
                lines={notes[k]}
                size={15}
                i={k + 1}
                soft
              />
            )}
            <Flow
              from={edge}
              to={centreEdge}
              dir={sp.dir}
              rand={rand}
              i={k + 1}
            />
          </g>
        );
      })}
    </Svg>
  );
}
