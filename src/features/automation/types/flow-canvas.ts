import type { ReactNode } from "react";

import type { FlowCardNode } from "@/automation/components/flow-automation/flow-canvas/flow-card";
import type { StepMenuGroup } from "@/automation/types/step-menu";
import type { FlowTree, Slot } from "@/automation/utils/flow-tree";

export interface FlowCanvasProps {
  tree: FlowTree;
  nodes: Map<string, FlowCardNode>;
  selected: string | null;
  severity: Map<string, "error" | "warning">;
  stepGroups: StepMenuGroup[];
  triggerGroups: StepMenuGroup[];
  showStats: boolean;
  /** Something floated top right on the canvas, e.g. the analytics toggle. */
  overlay?: ReactNode;
  onSelect: (id: string | null) => void;
  onInsert: (slots: Slot[], type: string) => void;
  onMove: (id: string, slots: Slot[]) => void;
  onAddTrigger: (type: string) => void;
  /** Toggle whether each trigger has its own first steps before the shared
   *  flow. Only shown with more than one trigger. */
  onSetSplit: (split: boolean) => void;
}
