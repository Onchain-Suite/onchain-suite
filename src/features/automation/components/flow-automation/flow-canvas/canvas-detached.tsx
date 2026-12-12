"use client";

import { CanvasCard } from "./canvas-card";
import { useFlowCanvasContext } from "@/automation/hooks/use-flow-canvas-context";

/** Steps that lost their connection to the flow, kept visible so they can be fixed. */
export function CanvasDetached() {
  const { tree, nodes } = useFlowCanvasContext();
  if (tree.detached.length === 0) return null;
  return (
    <div className="ab-detached">
      <span>
        Not connected to the flow. Open its settings to remove it, or add it
        back with a + on the line where it belongs.
      </span>
      {tree.detached.map((id) => (
        <CanvasCard
          key={id}
          id={id}
          trigger={nodes.get(id)?.type === "trigger"}
        />
      ))}
    </div>
  );
}
