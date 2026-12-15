import type { CSSProperties } from "react";

import { BrandLogoImage } from "./brand-logo-image";
import { FaviconMark } from "./favicon-mark";
import { PlayWhenVisible } from "./play-when-visible";
import {
  type BrandLogo,
  faviconFor,
  logoFor,
  ORBIT_INNER,
  ORBIT_OUTER,
  type OrbitLogo,
} from "@/website/data/support-integrations";
import { orbitLayout, type OrbitNode } from "@/website/utils/support-links";

// The SVG layer and the HTML logo layer share one box: .sp-orbit reserves it
// with aspect-ratio, so the percentages from orbitLayout line up with the
// spokes at every width and nothing shifts when the art paints.
const W = 1000;
const H = 560;
const RX = 0.78;
const RY = 0.74;
// The inner ring (and its guide) is flatter than the outer one, so its logos
// fall between the outer ones on screen instead of stacking under them, and
// still clear them on a phone.
const INNER_RX = 0.62;
const INNER_RY = 0.48;

interface PlacedLogo extends OrbitNode {
  item: OrbitLogo;
  logo: BrandLogo | null;
  favicon: string | null;
}

interface Ring {
  rx: number;
  ry: number;
  startDeg: number;
}

const place = (items: ReadonlyArray<OrbitLogo>, ring: Ring): PlacedLogo[] =>
  orbitLayout(items.length, { width: W, height: H, ...ring }).map((n, i) => ({
    ...n,
    item: items[i],
    logo: logoFor(items[i].id),
    favicon: faviconFor(items[i].id),
  }));

const PLACED: ReadonlyArray<PlacedLogo> = [
  // Half a step off vertical, so no outer logo sits straight above the mark.
  ...place(ORBIT_OUTER, {
    rx: RX,
    ry: RY,
    startDeg: -90 + 180 / ORBIT_OUTER.length,
  }),
  // On the diagonals, which fall between two outer spokes.
  ...place(ORBIT_INNER, { rx: INNER_RX, ry: INNER_RY, startDeg: -45 }),
];
// Pulses fire in this order rather than round the rings, so the syncing reads
// as calm and scattered instead of a spinning clock hand. One slot per spoke.
const PULSE_ORDER = [0, 7, 3, 10, 5, 1, 8, 4, 11, 2, 9, 6];
// Faint "constellation" points between the guides, in viewBox units.
const STARS: ReadonlyArray<readonly [number, number]> = [
  [180, 96],
  [318, 470],
  [612, 64],
  [838, 430],
  [92, 318],
  [905, 170],
  [452, 512],
  [700, 286],
];

const vars = (v: Record<string, number>) => v as CSSProperties;

/**
 * The /support hero art: the OnchainSuite mark at the centre, integration
 * logos on two ellipses around it, a spoke from each, and a soft pulse that
 * travels a spoke inward now and then, as if that tool were syncing. Pure SVG
 * and CSS keyframes (support.css); every element's resting style is the
 * finished picture, so reduced motion (which ns.css turns into
 * `animation: none`) shows the static composition. Decorative: the page
 * carries a text equivalent beside it.
 */
export function SupportOrbit() {
  return (
    <PlayWhenVisible className="sp-orbit">
      <svg
        className="sp-orbit-svg"
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        focusable="false"
      >
        <ellipse
          className="sp-guide"
          cx={W / 2}
          cy={H / 2}
          rx={RX * (W / 2)}
          ry={RY * (H / 2)}
        />
        <ellipse
          className="sp-guide sp-guide-in"
          cx={W / 2}
          cy={H / 2}
          rx={INNER_RX * (W / 2)}
          ry={INNER_RY * (H / 2)}
        />
        {STARS.map(([x, y], i) => (
          <circle
            key={`${x}-${y}`}
            className="sp-star"
            cx={x}
            cy={y}
            r={2.2}
            style={vars({ "--i": i })}
          />
        ))}
        {PLACED.map((n, i) => (
          <path
            key={`spoke-${n.item.name}`}
            className="sp-spoke"
            d={n.d}
            pathLength={1}
            style={vars({ "--i": i })}
          />
        ))}
        {PLACED.map((n, i) => (
          <path
            key={`pulse-${n.item.name}`}
            className="sp-pulse"
            d={n.d}
            pathLength={1}
            style={vars({ "--p": PULSE_ORDER[i] ?? i })}
          />
        ))}
      </svg>

      <div className="sp-hub">
        <span className="sp-ripple" />
        <span className="sp-ripple sp-ripple-2" />
        <span className="sp-hub-tile">
          <svg className="sp-hub-mark" focusable="false">
            <use href="#ocs-mark" fill="url(#mg)" />
          </svg>
        </span>
      </div>

      {PLACED.map((n, i) => (
        <div
          key={n.item.name}
          className="sp-node"
          style={
            {
              left: `${n.left}%`,
              top: `${n.top}%`,
              "--i": i,
            } as CSSProperties
          }
        >
          <span className="sp-node-tile">
            {n.logo ? (
              <BrandLogoImage logo={n.logo} box={32} />
            ) : n.favicon ? (
              <FaviconMark
                src={n.favicon}
                letter={n.item.name[0] ?? ""}
                size={32}
              />
            ) : null}
          </span>
        </div>
      ))}
    </PlayWhenVisible>
  );
}
