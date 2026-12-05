/** The centre on top, a spine down the middle, spokes in two columns joined
    to the spine sideways, so no arrow crosses a box. */
import type { HubWideProps } from "@/website/components/retention-playbook/sketch/diagrams/hub-wide";
import {
  Flow,
  Ink,
  Svg,
  Words,
} from "@/website/components/retention-playbook/sketch/diagrams/primitives";
import { NARROW } from "@/website/constants/sketch-diagrams";
import { roughLine, roughRect, wrapLines } from "@/website/utils/sketch";

export function HubNarrow({ centre, spokes, rand }: HubWideProps) {
  const colW = 136;
  const spineX = NARROW / 2;
  const xs = [6, NARROW - 6 - colW];
  const bh = 46;
  const cw = 240;
  const ch = 50;
  const cx = (NARROW - cw) / 2;
  const cNote = centre.note ? wrapLines(centre.note, 34) : [];
  const spineTop = 8 + ch + (cNote.length ? 14 + cNote.length * 15 : 0) + 4;
  const spokesTop = spineTop + 26;
  const notes = spokes.map((sp) => (sp.note ? wrapLines(sp.note, 20) : []));
  const labels = spokes.map((sp) => wrapLines(sp.label, 13));
  const rowCount = Math.ceil(spokes.length / 2);
  const rowH = Array.from({ length: rowCount }, (_, r) => {
    const lines = Math.max(
      notes[r * 2]?.length ?? 0,
      notes[r * 2 + 1]?.length ?? 0
    );
    return bh + (lines ? 8 + lines * 15 : 0) + 24;
  });
  const ys = rowH.map(
    (_, r) => spokesTop + rowH.slice(0, r).reduce((a, b) => a + b, 0)
  );
  const total = spokesTop + rowH.reduce((a, b) => a + b, 0) - 16;
  const spineEnd = ys[rowCount - 1] + bh / 2;
  return (
    <Svg w={NARROW} h={total} wide={false}>
      <Ink d={roughRect(cx, 8, cw, ch, rand)} i={0} />
      <Words
        x={NARROW / 2}
        y={8 + ch / 2 + 7 - (wrapLines(centre.label, 22).length - 1) * 11}
        lines={wrapLines(centre.label, 22)}
        size={20}
        i={0}
      />
      {cNote.length > 0 && (
        <Words
          x={NARROW / 2}
          y={8 + ch + 20}
          lines={cNote}
          size={13}
          i={0}
          soft
        />
      )}
      <Ink d={roughLine(spineX, spineTop, spineX, spineEnd, rand)} i={0} />
      {spokes.map((sp, k) => {
        const r = Math.floor(k / 2);
        const isLeft = k % 2 === 0;
        const x = xs[k % 2];
        const y = ys[r];
        const edge: [number, number] = isLeft
          ? [x + colW + 3, y + bh / 2]
          : [x - 3, y + bh / 2];
        const spine: [number, number] = isLeft
          ? [spineX - 3, y + bh / 2]
          : [spineX + 3, y + bh / 2];
        return (
          <g key={sp.label}>
            <Ink d={roughRect(x, y, colW, bh, rand)} i={k + 1} tone={sp.tone} />
            <Words
              x={x + colW / 2}
              y={y + bh / 2 + 7 - (labels[k].length - 1) * 10}
              lines={labels[k]}
              size={18}
              i={k + 1}
            />
            {notes[k].length > 0 && (
              <Words
                x={x + colW / 2}
                y={y + bh + 20}
                lines={notes[k]}
                size={13}
                i={k + 1}
                soft
              />
            )}
            <Flow from={edge} to={spine} dir={sp.dir} rand={rand} i={k + 1} />
          </g>
        );
      })}
    </Svg>
  );
}
