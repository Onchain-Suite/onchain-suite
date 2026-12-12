/**
 * Pure helpers for /support: the in-app deep link an integration tile opens,
 * and the geometry of the hero's hub-and-spoke animation. No React, no DOM, so
 * both are unit tested without rendering.
 */

export const APP_ORIGIN = "https://app.onchainsuite.com";

/** The Integrations tabs a support tile can open. */
export type IntegrationTab = "sources" | "migrate" | "apps";

/**
 * What a tile asks the Integrations page to open: `connect=<id>` on Migrate
 * and Apps, `source=<id>` on Sources. Absent when the page has no deep link
 * for that id: the tile then opens the right tab and nothing else.
 */
export interface IntegrationOpen {
  param: "connect" | "source";
  id: string;
}

/**
 * Where a support tile sends someone: the Integrations page in the app, on
 * the right tab, with the integration to open when there is a deep link for
 * it. Signed-out visitors pass through sign-in first; the app keeps the query
 * string.
 */
export function integrationUrl(
  tab: IntegrationTab,
  open?: IntegrationOpen | null
): string {
  const url = new URL("/integrations", APP_ORIGIN);
  url.searchParams.set("tab", tab);
  if (open) url.searchParams.set(open.param, open.id);
  return url.toString();
}

export interface OrbitBox {
  /** viewBox width and height of the SVG layer. */
  width: number;
  height: number;
  /** Ellipse radii as a share of half the box (0 to 1). */
  rx: number;
  ry: number;
  /** Angle of the first node in degrees, 0 = right, clockwise. */
  startDeg?: number;
  /** How far each spoke bows sideways, as a share of its length. */
  bend?: number;
}

export interface OrbitNode {
  /** Node centre in viewBox units. */
  x: number;
  y: number;
  /** The same point as a percentage of the box, for the HTML logo layer. */
  left: number;
  top: number;
  /** Spoke from the node to the centre: a quadratic curve in viewBox units. */
  d: string;
}

const round = (n: number) => Math.round(n * 100) / 100;

/**
 * Places `count` nodes evenly on an ellipse around the centre of the box and
 * draws one gently curved spoke from each node to the centre. Every spoke
 * starts at its node, so a dash animated along it travels inward, towards the
 * mark in the middle.
 */
export function orbitLayout(count: number, box: OrbitBox): OrbitNode[] {
  if (!Number.isInteger(count) || count <= 0) return [];
  const { width, height, rx, ry, startDeg = 0, bend = 0.12 } = box;
  const cx = width / 2;
  const cy = height / 2;
  const step = (2 * Math.PI) / count;
  const start = (startDeg * Math.PI) / 180;

  return Array.from({ length: count }, (_, i) => {
    const a = start + i * step;
    const x = cx + Math.cos(a) * rx * cx;
    const y = cy + Math.sin(a) * ry * cy;
    // Control point: the spoke's midpoint pushed along its normal, alternating
    // sides so neighbouring spokes bow apart rather than all one way.
    const dx = cx - x;
    const dy = cy - y;
    const side = i % 2 === 0 ? 1 : -1;
    const qx = x + dx / 2 - dy * bend * side;
    const qy = y + dy / 2 + dx * bend * side;
    return {
      x: round(x),
      y: round(y),
      left: round((x / width) * 100),
      top: round((y / height) * 100),
      d: `M${round(x)} ${round(y)} Q${round(qx)} ${round(qy)} ${round(cx)} ${round(cy)}`,
    };
  });
}

export interface Size {
  width: number;
  height: number;
}

/**
 * The largest size with the logo's aspect ratio that fits a square `box`, in
 * whole pixels. next/image takes it as width/height, so a tall mark (Figma)
 * keeps its proportions and srcset asks only for what the tile shows.
 */
export function fitBox(intrinsic: Size, box: number): Size {
  const { width, height } = intrinsic;
  if (width <= 0 || height <= 0 || box <= 0) return { width: box, height: box };
  const scale = box / Math.max(width, height);
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}
