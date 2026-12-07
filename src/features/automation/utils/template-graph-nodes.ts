import type {
  FlowEdge,
  FlowNode,
  TemplateStep,
} from "@/automation/data/protocol-templates";

export const EDGE_COLORS = {
  default: "#6366f1",
  success: "#10b981",
  danger: "#ef4444",
} as const;

export const stepNodeType = (step: TemplateStep): FlowNode["type"] => {
  switch (step.kind) {
    case "trigger":
      return "trigger";
    case "wait":
    case "wait_for":
      return "wait";
    case "branch":
      return "branch";
    default:
      return "email";
  }
};

export const stepNodeData = (step: TemplateStep): Record<string, unknown> => {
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
    case "wait_for":
      return {
        label: step.label ?? "Wait for an event",
        nodeType: "wait",
        mode: "until_event",
        waitFor: step.event,
        duration: `${step.days} day${step.days === 1 ? "" : "s"}`,
        seconds: step.days * 86_400,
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
        // `body`, executeSendEmailNode reads templateId or body, and a
        // display name is neither.
        template: step.template,
        subject: step.subject,
        body: step.body,
        ...(step.dynamicFields ? { dynamicFields: step.dynamicFields } : {}),
      };
  }
};

export type EdgeHandle = "yes" | "no" | "matched" | "timeout";

export const makeEdge = (
  source: string,
  target: string,
  sourceHandle?: EdgeHandle
): FlowEdge => {
  const color =
    sourceHandle === "yes" || sourceHandle === "matched"
      ? EDGE_COLORS.success
      : sourceHandle === "no" || sourceHandle === "timeout"
        ? EDGE_COLORS.danger
        : EDGE_COLORS.default;
  return {
    id: `e-${source}-${target}${sourceHandle ? `-${sourceHandle}` : ""}`,
    source,
    target,
    ...(sourceHandle ? { sourceHandle } : {}),
    // The runtime reads a wait's timeout path off the label, not the handle.
    ...(sourceHandle === "timeout" ? { label: "timeout" } : {}),
    type: "addable",
    animated: true,
    style: { stroke: color, strokeWidth: 2.5 },
    markerEnd: { type: "arrowclosed", color },
  };
};

/** Where the next step attaches: a node, and which of its paths. */
export type Tail = { id: string; handle?: EdgeHandle };
