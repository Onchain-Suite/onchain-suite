"use client";

import "./flow-canvas.css";
import { CanvasDetached } from "./canvas-detached";
import { CanvasEntries } from "./canvas-entries";
import { CanvasStart } from "./canvas-start";
import { ZoomControls } from "./zoom-controls";
import { useFlowCanvas } from "@/automation/hooks/use-flow-canvas";
import { FlowCanvasContext } from "@/automation/hooks/use-flow-canvas-context";
import type { FlowCanvasProps } from "@/automation/types/flow-canvas";

/*
 * The canvas lays the automation out from its structure, the way the
 * reference Loop builder does. Nothing is placed or wired by hand: a "+" on
 * every line inserts a step exactly there, a step dragged onto a "+" moves
 * there, and an If / else draws its two paths and joins them back up.
 */

export type { FlowCanvasProps } from "@/automation/types/flow-canvas";

export function FlowCanvas(props: FlowCanvasProps) {
  const { tree, overlay } = props;
  const canvas = useFlowCanvas({ tree, onSelect: props.onSelect });

  return (
    <FlowCanvasContext value={props}>
      <div className="ab-canvaswrap">
        {/* The canvas takes focus so it pans with the arrow keys and zooms
            with + and -, as well as by dragging and by ctrl or cmd and the
            wheel. Every step inside is a real button. */}
        <div
          className="ab-canvas"
          ref={canvas.scrollerRef}
          role="region"
          aria-label="Automation canvas. Arrow keys pan, plus and minus zoom."
          tabIndex={0}
          {...canvas.handlers}
        >
          <div
            className="ab-stage"
            ref={canvas.stageRef}
            style={{ zoom: canvas.zoom }}
          >
            {tree.roots.length === 0 ? <CanvasStart /> : <CanvasEntries />}
            <CanvasDetached />
          </div>
        </div>
        {overlay && <div className="ab-overlay">{overlay}</div>}
        <ZoomControls
          zoom={canvas.zoom}
          onZoomIn={canvas.zoomIn}
          onZoomOut={canvas.zoomOut}
          onReset={canvas.resetZoom}
          onFit={canvas.fit}
        />
      </div>
    </FlowCanvasContext>
  );
}
