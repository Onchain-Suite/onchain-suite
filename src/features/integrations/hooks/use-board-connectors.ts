"use client";

import { type RefObject, useLayoutEffect, useState } from "react";

import { type BoardEdge, connectorPath } from "../utils/board";

export interface DrawnEdge extends BoardEdge {
  d: string;
}

export interface BoardConnectors {
  edges: DrawnEdge[];
  width: number;
  height: number;
}

const EMPTY: BoardConnectors = { edges: [], width: 0, height: 0 };

/** Centre of a port's edge facing the connector, relative to the board. */
function portPoint(el: Element, board: DOMRect, side: "out" | "in") {
  const r = el.getBoundingClientRect();
  return {
    x: (side === "out" ? r.right : r.left) - board.left,
    y: r.top + r.height / 2 - board.top,
  };
}

/**
 * Measure where each edge's ports sit inside `boardRef` and turn them into SVG
 * paths. Ports are found by their `data-port` attribute, so nodes stay plain
 * markup. Re-measured when the board resizes (a node grows, the window
 * narrows) and when the edges change; at most once per frame.
 */
export function useBoardConnectors(
  boardRef: RefObject<HTMLElement | null>,
  edges: BoardEdge[]
): BoardConnectors {
  const [drawn, setDrawn] = useState<BoardConnectors>(EMPTY);

  useLayoutEffect(() => {
    const board = boardRef.current;
    if (!board) return undefined;
    let frame = 0;

    const measure = () => {
      frame = 0;
      const rect = board.getBoundingClientRect();
      const find = (port: string) =>
        board.querySelector(`[data-port="${port.replace(/["\\]/g, "\\$&")}"]`);
      const next: DrawnEdge[] = [];
      for (const edge of edges) {
        const from = find(edge.from);
        const to = find(edge.to);
        if (!from || !to) continue;
        next.push({
          ...edge,
          d: connectorPath(
            portPoint(from, rect, "out"),
            portPoint(to, rect, "in")
          ),
        });
      }
      setDrawn({ edges: next, width: rect.width, height: rect.height });
    };
    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(measure);
    };

    measure();
    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(schedule);
    observer?.observe(board);
    return () => {
      observer?.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [boardRef, edges]);

  return drawn;
}
