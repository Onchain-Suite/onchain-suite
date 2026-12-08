import type { BuilderCatalogs } from "@/automation/hooks/use-builder-catalogs";
import type { BuilderPickers } from "@/automation/hooks/use-builder-pickers";
import type { FlowEditing } from "@/automation/hooks/use-flow-editing";
import type { SelectedStep } from "@/automation/hooks/use-selected-step";
import type { StepMutations } from "@/automation/hooks/use-step-mutations";
import type { Edge, Node } from "@/automation/types/flow-graph";
import type { BuilderIssue } from "@/automation/utils/builder-issues";

/** What the settings panel for the selected step reads and calls. */
export interface StepPanelModel {
  nodeId: string;
  node: Node;
  step: SelectedStep;
  /** What is still missing on this step, said once under the header. */
  setupHint: string;
  isNew: boolean;
  nodes: Node[];
  edges: Edge[];
  issues: BuilderIssue[];
  /** The journey has a goal (the A/B split defaults to goal conversions). */
  hasGoal: boolean;
  catalogs: BuilderCatalogs;
  pickers: BuilderPickers;
  mutations: StepMutations;
  editing: FlowEditing;
  openingEmailBuilder: boolean;
  openEmailBuilder: () => Promise<void>;
  /** Save the automation as a draft (an unsaved one is created first). */
  onSaveDraft: () => void;
  onClose: () => void;
}
