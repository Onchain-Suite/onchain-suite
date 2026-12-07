import type { AutomationsCreateBody } from "@/automation/automation.service";
import type {
  FlowEdge,
  FlowGraph,
  FlowNode,
  ProtocolTemplate,
  TemplateStep,
} from "@/automation/data/protocol-templates";
import {
  makeEdge,
  stepNodeData,
  stepNodeType,
  type Tail,
} from "@/automation/utils/template-graph-nodes";

/**
 * Convert a template's step list into a builder-ready flow graph.
 * Linear steps stack vertically; a branch fans its yes/no paths left/right
 * and ends the chain. A wait-for-event puts its "didn't happen" steps to the
 * side and joins them back: the next step follows both "did it" and the end
 * of the timeout steps, which is the GetOn wait, nudge, wait, nudge shape.
 * `seed` keeps node ids deterministic (useful for tests / SSR stability).
 */
export const buildTemplateGraph = (
  template: ProtocolTemplate,
  seed = 0
): FlowGraph => {
  const nodes: FlowNode[] = [];
  const edges: FlowEdge[] = [];
  let counter = 0;
  const nextId = (type: string) => `${type}-${seed}-${counter++}`;

  const COL_X = 400;
  const ROW_GAP = 150;

  /** Lays out `steps` after `tails`; returns what the next step attaches to. */
  const place = (
    steps: TemplateStep[],
    startX: number,
    startY: number,
    tails: Tail[]
  ): Tail[] => {
    let y = startY;
    let prev = tails;

    for (const step of steps) {
      const type = stepNodeType(step);
      const id = nextId(type);
      nodes.push({
        id,
        type,
        position: { x: startX, y },
        data: stepNodeData(step),
      });
      for (const t of prev) edges.push(makeEdge(t.id, id, t.handle));
      y += ROW_GAP;

      if (step.kind === "branch") {
        place(step.yes, startX - 220, y, [{ id, handle: "yes" }]);
        place(step.no, startX + 220, y, [{ id, handle: "no" }]);
        return []; // branches terminate the linear chain
      }
      if (step.kind === "wait_for") {
        const late = place(step.timeout, startX + 260, y, [
          { id, handle: "timeout" },
        ]);
        prev = [{ id, handle: "matched" }, ...late];
        y += ROW_GAP * step.timeout.length;
        continue;
      }

      prev = [{ id }];
    }
    return prev;
  };

  place(template.steps, COL_X, 50, []);
  return { nodes, edges };
};

/** Build the POST /automations payload from a protocol template. */
export const buildProtocolAutomation = (
  template: ProtocolTemplate,
  seed = 0
): AutomationsCreateBody => {
  const graph = buildTemplateGraph(template, seed);
  const triggerStep = template.steps.find(
    (s): s is Extract<TemplateStep, { kind: "trigger" }> => s.kind === "trigger"
  );

  // The REAL trigger type, and NOTHING the user has to choose.
  //
  // `contract: "Your Token"` and `chain: "All Chains"` are captions. Sending
  // them produced a draft the watch planner rejects, getAddress() does not
  // accept "Your Token", so the automation was created, looked configured,
  // and could never bind a watch. Omitting them leaves the field empty, which
  // the builder shows as unset and the go-live check refuses to publish until
  // the user fills in. An empty required field is a prompt; a plausible wrong
  // one is a trap.
  const trigger = triggerStep
    ? { type: triggerStep.triggerPreset, event: triggerStep.event }
    : undefined;

  return {
    name: template.name,
    description: template.description,
    trigger,
    triggerSpec: trigger,
    builder: graph,
    flowGraph: graph,
  };
};
