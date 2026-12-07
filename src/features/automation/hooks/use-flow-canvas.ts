import {
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
  useEffect,
  useRef,
  useState,
  type WheelEvent,
} from "react";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import {
  OPEN_FIT_FLOOR,
  WHEEL_ZOOM_FACTOR,
  ZOOM_MIN,
  ZOOM_STEP,
} from "@/automation/constants/flow-canvas";
import { useCanvasMenuStore } from "@/automation/stores/canvas-menu-store";
import {
  canvasKeyAction,
  clampZoom,
  fitZoom,
  treeHasSteps,
} from "@/automation/utils/flow-canvas";
import type { FlowTree } from "@/automation/utils/flow-tree";

interface UseFlowCanvasParams {
  tree: FlowTree;
  onSelect: (id: string | null) => void;
}

interface PanStart {
  x: number;
  y: number;
  left: number;
  top: number;
}

interface CanvasHandlers {
  onKeyDown: (e: KeyboardEvent<HTMLDivElement>) => void;
  onWheel: (e: WheelEvent<HTMLDivElement>) => void;
  onPointerDown: (e: PointerEvent<HTMLDivElement>) => void;
  onPointerMove: (e: PointerEvent<HTMLDivElement>) => void;
  onPointerUp: () => void;
  onPointerLeave: () => void;
  onClick: (e: MouseEvent<HTMLDivElement>) => void;
}

interface UseFlowCanvasResult {
  scrollerRef: RefObject<HTMLDivElement | null>;
  stageRef: RefObject<HTMLDivElement | null>;
  zoom: number;
  zoomIn: () => void;
  zoomOut: () => void;
  resetZoom: () => void;
  fit: () => void;
  handlers: CanvasHandlers;
}

/**
 * Zoom, fit, pan and keyboard control of the automation canvas. Opens zoomed
 * so as much shows as can still be read: all of it when it fits at 70% or
 * more, otherwise 70% with the rest a drag away. Once; after that the zoom is
 * the person's.
 */
export function useFlowCanvas({
  tree,
  onSelect,
}: UseFlowCanvasParams): UseFlowCanvasResult {
  const [zoom, setZoom] = useState(1);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const pan = useRef<PanStart | null>(null);
  const fitted = useRef(false);

  const fitTo = useStableCallback((floor: number) => {
    const s = scrollerRef.current;
    const st = stageRef.current;
    if (!s || !st) return;
    const box = st.getBoundingClientRect();
    setZoom(
      fitZoom({
        viewportWidth: s.clientWidth,
        viewportHeight: s.clientHeight,
        stageWidth: box.width,
        stageHeight: box.height,
        zoom,
        floor,
      })
    );
    s.scrollTo({
      top: 0,
      left: Math.max(0, (s.scrollWidth - s.clientWidth) / 2),
    });
  });

  const hasSteps = treeHasSteps(tree);
  // Measuring the laid-out canvas is a sync with the DOM; runs once, after
  // the first layout with steps (idempotent under StrictMode via `fitted`).
  useEffect(() => {
    if (fitted.current || !hasSteps) return;
    fitted.current = true;
    requestAnimationFrame(() => {
      const s = scrollerRef.current;
      const st = stageRef.current;
      if (
        st &&
        s &&
        (st.scrollWidth > s.clientWidth || st.scrollHeight > s.clientHeight)
      )
        fitTo(OPEN_FIT_FLOOR);
    });
  }, [hasSteps, fitTo]);

  // A new canvas never inherits an open menu from a previous one.
  useEffect(() => () => useCanvasMenuStore.getState().reset(), []);

  const zoomIn = () => setZoom((z) => clampZoom(z + ZOOM_STEP));
  const zoomOut = () => setZoom((z) => clampZoom(z - ZOOM_STEP));
  const resetZoom = () => setZoom(1);

  const handlers: CanvasHandlers = {
    onKeyDown: (e) => {
      const s = scrollerRef.current;
      if (e.target !== e.currentTarget || !s) return;
      const action = canvasKeyAction(e.key);
      if (!action) return;
      if (action.kind === "pan") {
        e.preventDefault();
        s.scrollBy(action.dx, action.dy);
      } else if (action.to === "in") zoomIn();
      else if (action.to === "out") zoomOut();
      else resetZoom();
    },
    onWheel: (e) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        setZoom((z) => clampZoom(z - e.deltaY * WHEEL_ZOOM_FACTOR));
      }
    },
    onPointerDown: (e) => {
      if ((e.target as Element).closest("button, input, select, textarea, a"))
        return;
      const s = scrollerRef.current;
      if (s)
        pan.current = {
          x: e.clientX,
          y: e.clientY,
          left: s.scrollLeft,
          top: s.scrollTop,
        };
    },
    onPointerMove: (e) => {
      const s = scrollerRef.current;
      if (!pan.current || !s) return;
      s.scrollLeft = pan.current.left - (e.clientX - pan.current.x);
      s.scrollTop = pan.current.top - (e.clientY - pan.current.y);
    },
    onPointerUp: () => {
      pan.current = null;
    },
    onPointerLeave: () => {
      pan.current = null;
    },
    onClick: (e) => {
      const t = e.target as Element;
      if (t === e.currentTarget || t.classList?.contains("ab-stage"))
        onSelect(null);
    },
  };

  return {
    scrollerRef,
    stageRef,
    zoom,
    zoomIn,
    zoomOut,
    resetZoom,
    fit: () => fitTo(ZOOM_MIN),
    handlers,
  };
}
