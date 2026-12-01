import type { AutomationsCreateBody } from "../automation.service";
import type {
  FlowEdge,
  FlowGraph,
  FlowNode,
  ProtocolTemplate,
  TemplateStep,
} from "../data/protocol-templates";

/*
 * A template's step list as a builder graph and a create payload. Moved out
 * of data/protocol-templates.ts (CLAUDE.md 15.5): that file is the catalogue,
 * this is the logic that turns an entry into nodes and edges.
 */

const EDGE_COLORS = {
  default: "#6366f1",
  success: "#10b981",
  danger: "#ef4444",
} as const;

const stepNodeType = (step: TemplateStep): FlowNode["type"] => {
  switch (step.kind) {
    case "trigger":
      return "trigger";
    case "wait":
      return "wait";
    case "branch":
      return "branch";
    default:
      return "email";
  }
};

const stepNodeData = (step: TemplateStep): Record<string, unknown> => {
  switch (step.kind) {
    case "trigger":
      return {
        label: step.label,
        // The real trigger type, so the builder opens the right panel and the
        // runtime recognises it. `triggerType` is display grouping only.
        type: step.triggerPreset,
        nodeType: step.triggerPreset,
        event: step.event,
        // contract/chain are deliberately ABSENT. The template's values are
        // captions ("Your Token", "All Chains") which the watch planner
        // rejects; leaving the fields empty makes the builder prompt for them
        // and the go-live check hold the flow until they are set.
        ...(step.requires?.length ? { requires: step.requires } : {}),
        ...(step.preview ? { preview: step.preview } : {}),
      };
    case "wait":
      return {
        label: step.label ?? "Wait",
        nodeType: "wait",
        duration: step.duration,
      };
    case "branch":
      return {
        label: step.label ?? "Branch",
        nodeType: "branch",
        condition: step.condition,
      };
    case "email":
      return {
        label: step.label ?? step.template,
        nodeType: "send_email",
        // `template` is the card's display name. The SENDABLE content is
        // `body` — executeSendEmailNode reads templateId or body, and a
        // display name is neither.
        template: step.template,
        subject: step.subject,
        body: step.body,
        ...(step.dynamicFields ? { dynamicFields: step.dynamicFields } : {}),
      };
  }
};

const makeEdge = (
  source: string,
  target: string,
  sourceHandle?: "yes" | "no"
): FlowEdge => {
  const color =
    sourceHandle === "yes"
      ? EDGE_COLORS.success
      : sourceHandle === "no"
        ? EDGE_COLORS.danger
        : EDGE_COLORS.default;
  return {
    id: `e-${source}-${target}${sourceHandle ? `-${sourceHandle}` : ""}`,
    source,
    target,
    ...(sourceHandle ? { sourceHandle } : {}),
    type: "addable",
    animated: true,
    style: { stroke: color, strokeWidth: 2.5 },
    markerEnd: { type: "arrowclosed", color },
  };
};

/**
 * Convert a template's step list into a builder-ready flow graph.
 * Linear steps stack vertically; a branch fans its yes/no paths left/right.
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

  const place = (
    steps: TemplateStep[],
    startX: number,
    startY: number,
    parentId: string | null,
    parentHandle?: "yes" | "no"
  ): void => {
    let y = startY;
    let prevId = parentId;
    let prevHandle = parentHandle;

    for (const step of steps) {
      const type = stepNodeType(step);
      const id = nextId(type);
      nodes.push({
        id,
        type,
        position: { x: startX, y },
        data: stepNodeData(step),
      });
      if (prevId) edges.push(makeEdge(prevId, id, prevHandle));
      prevHandle = undefined;
      y += ROW_GAP;

      if (step.kind === "branch") {
        place(step.yes, startX - 220, y, id, "yes");
        place(step.no, startX + 220, y, id, "no");
        return; // branches terminate the linear chain
      }

      prevId = id;
    }
  };

  place(template.steps, COL_X, 50, null);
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
  // them produced a draft the watch planner rejects — getAddress() does not
  // accept "Your Token" — so the automation was created, looked configured,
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
