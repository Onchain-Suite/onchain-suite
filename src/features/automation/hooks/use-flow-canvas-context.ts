import { createContext, useContext } from "react";

import type { FlowCanvasProps } from "@/automation/types/flow-canvas";

/** The canvas's props, read by the pieces that need them instead of being drilled. */
export const FlowCanvasContext = createContext<FlowCanvasProps | null>(null);

export function useFlowCanvasContext(): FlowCanvasProps {
  const ctx = useContext(FlowCanvasContext);
  if (!ctx) throw new Error("useFlowCanvasContext needs a FlowCanvas");
  return ctx;
}
