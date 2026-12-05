import {
  Ink,
  Svg,
  Words,
} from "@/website/components/retention-playbook/sketch/diagrams/primitives";
import type { StackLayer } from "@/website/components/retention-playbook/sketch/diagrams/types";
import { WIDE } from "@/website/constants/sketch-diagrams";
import { type Rand, roughLine, roughRect } from "@/website/utils/sketch";

export interface StackWideProps {
  layers: StackLayer[];
  rand: Rand;
}

/** Layers, narrowest on top, on a hatched ground line. */
export function StackWide({ layers, rand }: StackWideProps) {
  const bh = 54;
  const top = 10;
  const n = layers.length;
  const maxW = WIDE - 60;
  const minW = Math.min(360, maxW);
  const step = n > 1 ? (maxW - minW) / (n - 1) : 0;
  const ground = top + n * bh + 6;
  const hatch = Array.from({ length: 34 }, (_, k) => 40 + k * 20);
  return (
    <Svg w={WIDE} h={ground + 22} wide>
      {layers.map((layer, i) => {
        const w = minW + i * step;
        const x = (WIDE - w) / 2;
        const y = top + i * bh;
        return (
          <g key={layer.label}>
            <Ink d={roughRect(x, y, w, bh - 4, rand)} i={n - i} />
            <Words
              x={WIDE / 2}
              y={y + bh / 2 + 4}
              lines={[`${layer.label}  →  ${layer.note}`]}
              size={20}
              i={n - i}
            />
          </g>
        );
      })}
      <Ink d={roughLine(30, ground, WIDE - 30, ground, rand)} i={0} />
      {hatch.map((hx) => (
        <Ink
          key={hx}
          d={roughLine(hx, ground + 2, hx - 10, ground + 14, rand, 0.4)}
          i={0}
        />
      ))}
    </Svg>
  );
}
