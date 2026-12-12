"use client";

import { FlowCard } from "./flow-card";
import { useFlowCanvasContext } from "@/automation/hooks/use-flow-canvas-context";

interface CanvasCardProps {
  id: string;
  trigger?: boolean;
}

/** The step card for a node id, with its selection, severity and stats from the canvas. */
export function CanvasCard({ id, trigger }: CanvasCardProps) {
  const { nodes, selected, severity, showStats, onSelect } =
    useFlowCanvasContext();
  const node = nodes.get(id);
  if (!node) return null;
  return (
    <FlowCard
      node={node}
      trigger={trigger}
      selected={selected === id}
      severity={severity.get(id)}
      showStats={showStats}
      onSelect={onSelect}
    />
  );
}
