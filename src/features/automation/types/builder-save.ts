import type { Edge, Node } from "@/automation/types/flow-graph";
import type { AutomationData } from "@/automation/utils";

/** What every builder persistence hook needs to build a wire graph. */
export interface BuilderGraphSnapshot {
  automationId: string;
  isNew: boolean;
  nodes: Node[];
  edges: Edge[];
  flowSettings: Record<string, unknown>;
  automationData: AutomationData;
}

/** A query handle that can be refetched (detail, watches). */
export interface Refetchable {
  refetch: () => Promise<unknown>;
}
