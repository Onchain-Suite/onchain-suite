"use client";

import { useRef } from "react";

import { Frame, FramePanel } from "@/components/reui/frame";

import { cn } from "@/lib/utils";

import { useBoardConnectors } from "@/integrations/hooks/use-board-connectors";
import type { BoardEdge, EdgeTone } from "@/integrations/utils/board";

const STROKE: Record<EdgeTone, string> = {
  success: "stroke-success",
  warning: "stroke-warning",
  error: "stroke-error",
  primary: "stroke-primary",
  muted: "stroke-ink-tertiary",
};

export interface BoardCanvasProps {
  /** Accessible name of the board region. */
  label: string;
  edges: BoardEdge[];
  /**
   * Edge ids to draw at full strength; every other edge fades back. Empty or
   * undefined draws them all at rest.
   */
  highlight?: ReadonlySet<string>;
  /** The board's columns. Ports inside them carry `data-port`. */
  children: React.ReactNode;
  /** Grid template for the columns at md and up. */
  columnsClassName: string;
  className?: string;
}

/**
 * A canvas-style board: a dotted surface with the nodes laid out in columns
 * and curved connectors drawn between their ports underneath. Under md the
 * columns stack and the connectors are hidden, since a line from one stacked
 * card to another says nothing.
 */
export function BoardCanvas({
  label,
  edges,
  highlight,
  children,
  columnsClassName,
  className,
}: BoardCanvasProps) {
  const boardRef = useRef<HTMLDivElement>(null);
  const drawn = useBoardConnectors(boardRef, edges);
  const focused = highlight !== undefined && highlight.size > 0;

  return (
    <Frame spacing="sm" className={className}>
      <FramePanel className="overflow-x-auto p-0">
        <div
          ref={boardRef}
          role="region"
          aria-label={label}
          className="relative min-w-0 bg-[radial-gradient(var(--color-border)_1px,transparent_1px)] [background-size:16px_16px] p-4 md:min-w-[760px] md:p-6"
        >
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 hidden md:block"
            width={drawn.width}
            height={drawn.height}
          >
            {drawn.edges.map((edge) => {
              const on = !focused || highlight.has(edge.id);
              return (
                <path
                  key={edge.id}
                  d={edge.d}
                  fill="none"
                  strokeWidth={on && focused ? 2 : 1.5}
                  strokeLinecap="round"
                  strokeDasharray={edge.dashed ? "4 5" : undefined}
                  className={cn(
                    STROKE[edge.tone],
                    "transition-opacity duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    on ? "opacity-90" : "opacity-15"
                  )}
                />
              );
            })}
          </svg>
          <div className={cn("relative grid gap-6", columnsClassName)}>
            {children}
          </div>
        </div>
      </FramePanel>
    </Frame>
  );
}

export interface PortProps {
  /** The `data-port` id edges refer to. */
  id: string;
  side: "in" | "out";
  tone?: EdgeTone;
  className?: string;
}

const DOT: Record<EdgeTone, string> = {
  success: "bg-success",
  warning: "bg-warning",
  error: "bg-error",
  primary: "bg-primary",
  muted: "bg-ink-tertiary",
};

/** A connector's anchor on a node's edge: a small ringed dot. */
export function Port({ id, side, tone = "muted", className }: PortProps) {
  return (
    <span
      aria-hidden="true"
      data-port={id}
      className={cn(
        "absolute top-1/2 hidden size-2.5 -translate-y-1/2 rounded-full ring-2 ring-card md:block",
        side === "out" ? "-right-[5px]" : "-left-[5px]",
        DOT[tone],
        className
      )}
    />
  );
}
