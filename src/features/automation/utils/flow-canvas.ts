import {
  FIT_PADDING,
  PAN_STEP,
  ZOOM_MAX,
  ZOOM_MIN,
} from "@/automation/constants/flow-canvas";
import type { FlowPath, FlowTree, Slot } from "@/automation/utils/flow-tree";

/** Stable identity of an insertion point. */
export const slotKey = (slots: Slot[]) =>
  slots.map((s) => `${s.source}:${s.handle ?? ""}>${s.target ?? ""}`).join("|");

/** Do a branch's paths meet again? If not, each simply ends. */
export const forkOpen = (paths: { path: FlowPath }[]) =>
  !paths.some((p) => p.path.tails.some((t) => t.target));

export const clampZoom = (z: number) =>
  Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, +z.toFixed(2)));

/** Whether any path of the tree has a step. */
export const treeHasSteps = (tree: FlowTree) =>
  tree.path.steps.length > 0 || tree.lanes.some((l) => l.path.steps.length > 0);

interface FitInput {
  viewportWidth: number;
  viewportHeight: number;
  /** Rendered (zoomed) size of the stage. */
  stageWidth: number;
  stageHeight: number;
  zoom: number;
  floor: number;
}

/** Fit takes the smaller of the two ratios, so the whole flow shows, across and down. */
export function fitZoom(f: FitInput) {
  const across = (f.viewportWidth - FIT_PADDING) / (f.stageWidth / f.zoom);
  const down = (f.viewportHeight - FIT_PADDING) / (f.stageHeight / f.zoom);
  return Math.max(f.floor, clampZoom(Math.min(1, across, down)));
}

export type CanvasKeyAction =
  | { kind: "pan"; dx: number; dy: number }
  | { kind: "zoom"; to: "in" | "out" | "reset" };

const PAN_KEYS: Record<string, [number, number]> = {
  ArrowUp: [0, -PAN_STEP],
  ArrowDown: [0, PAN_STEP],
  ArrowLeft: [-PAN_STEP, 0],
  ArrowRight: [PAN_STEP, 0],
};

/** What a key does on the focused canvas, or null for keys it ignores. */
export function canvasKeyAction(key: string): CanvasKeyAction | null {
  if (Object.hasOwn(PAN_KEYS, key)) {
    const [dx, dy] = PAN_KEYS[key];
    return { kind: "pan", dx, dy };
  }
  if (key === "+" || key === "=") return { kind: "zoom", to: "in" };
  if (key === "-") return { kind: "zoom", to: "out" };
  if (key === "0") return { kind: "zoom", to: "reset" };
  return null;
}
