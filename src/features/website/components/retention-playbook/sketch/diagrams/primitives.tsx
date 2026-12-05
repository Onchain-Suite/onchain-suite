import type { CSSProperties, ReactNode } from "react";

import type { FlowDir } from "@/website/components/retention-playbook/sketch/diagrams/types";
import type { StageTone } from "@/website/types/retention-playbook";
import { type Rand, roughArrow } from "@/website/utils/sketch";

interface InkProps {
  d: string;
  i: number;
  tone?: StageTone;
}

export function Ink({ d, i, tone }: InkProps) {
  return (
    <path
      d={d}
      pathLength={1}
      className={`rp-ink${tone ? ` ink-${tone}` : ""}`}
      style={{ "--i": i } as CSSProperties}
    />
  );
}

interface WordsProps {
  x: number;
  y: number;
  lines: string[];
  size: number;
  i: number;
  anchor?: "start" | "middle";
  soft?: boolean;
}

export function Words({
  x,
  y,
  lines,
  size,
  i,
  anchor = "middle",
  soft = false,
}: WordsProps) {
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      textAnchor={anchor}
      className={`rp-hand${soft ? " is-soft" : ""}`}
      style={{ "--i": i } as CSSProperties}
    >
      {lines.map((line, k) => (
        // Wrapped lines of one label do not repeat, so the text is the key.
        <tspan key={line} x={x} dy={k === 0 ? 0 : size * 1.12}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

interface SvgProps {
  w: number;
  h: number;
  wide: boolean;
  children: ReactNode;
}

export function Svg({ w, h, wide, children }: SvgProps) {
  return (
    <svg
      viewBox={`0 0 ${w} ${Math.ceil(h)}`}
      className={`rp-art-svg ${wide ? "rp-art-wide" : "rp-art-narrow"}`}
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

interface FlowProps {
  from: [number, number];
  to: [number, number];
  dir?: FlowDir;
  rand: Rand;
  i: number;
}

/** An arrow between two points, pointing in, out, or both ways. */
export function Flow({ from, to, dir = "in", rand, i }: FlowProps) {
  if (dir === "both") {
    // Two arrows a few pixels apart, one each way.
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const len = Math.hypot(dx, dy) || 1;
    const ox = (-dy / len) * 5;
    const oy = (dx / len) * 5;
    return (
      <>
        <Ink
          d={roughArrow(
            from[0] + ox,
            from[1] + oy,
            to[0] + ox,
            to[1] + oy,
            rand
          )}
          i={i}
        />
        <Ink
          d={roughArrow(
            to[0] - ox,
            to[1] - oy,
            from[0] - ox,
            from[1] - oy,
            rand
          )}
          i={i}
        />
      </>
    );
  }
  const [a, b] = dir === "out" ? [to, from] : [from, to];
  return <Ink d={roughArrow(a[0], a[1], b[0], b[1], rand)} i={i} />;
}
