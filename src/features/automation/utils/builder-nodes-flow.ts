import { isJsonObject } from "@/lib/utils";

import type { Node } from "@/automation/types/flow-graph";
import {
  nodeIsTrigger,
  NON_ONCHAIN_TRIGGER_TYPES,
  TRIGGER_TO_GOAL_EVENT,
} from "@/automation/utils/builder-catalog-triggers";
import { asString } from "@/automation/utils/coerce";
import { nodeTriggerType } from "@/automation/utils/trigger-type";

/** The trigger node, recognized by renderer key or canonical type. */
const findTriggerNode = (nodes: Node[]): Node | undefined =>
  nodes.find((n) =>
    nodeIsTrigger(n.type, String((n.data as { type?: string })?.type ?? ""))
  );

/**
 * The chain this flow is already on, read off its trigger node.
 *
 * The palette has no chain of its own - chain is per-node - so the only
 * honest signal is what the flow already targets. Undefined on an empty
 * canvas, which correctly disables nothing.
 */
export const flowChainOf = (nodes: Node[]): string | undefined => {
  const trigger = findTriggerNode(nodes);
  const chain = String((trigger?.data as { chain?: string })?.chain ?? "");
  return chain.length > 0 ? chain : undefined;
};

/**
 * The goal event this flow's trigger would collide with, so the goal picker
 * can warn before the user configures a rate that is always 100%.
 */
export const triggerEventTypeOf = (nodes: Node[]): string | undefined => {
  const trigger = findTriggerNode(nodes);
  if (!trigger) return undefined;
  const key =
    String((trigger.data as { type?: string })?.type ?? "") || trigger.type;
  return TRIGGER_TO_GOAL_EVENT[key ?? ""];
};

/** How many steps are triggers. */
export const countTriggers = (nodes: Node[]): number =>
  nodes.filter((n) =>
    nodeIsTrigger(
      n.type,
      isJsonObject(n.data) ? asString(n.data.triggerType) : ""
    )
  ).length;

/**
 * Does the flow send email? A send-email step needs a verified sending domain,
 * or it can't deliver to Gmail/Outlook.
 */
export const hasEmailNode = (nodes: Node[]): boolean =>
  nodes.some((n) => {
    const t = isJsonObject(n.data) ? asString(n.data.nodeType) : "";
    return (
      n.type === "email" ||
      t === "send_email" ||
      (isJsonObject(n.data) && asString(n.data.actionType) === "send_email")
    );
  });

/**
 * Onchain triggers fire off enriched wallet activity, which needs a saved
 * contract; the nudge shows only when such a trigger is in the flow.
 */
export const hasOnchainTriggerNode = (nodes: Node[]): boolean =>
  nodes.some((n) => {
    if (n.type !== "trigger") return false;
    const triggerType = nodeTriggerType(n);
    return (
      triggerType.length > 0 &&
      triggerType !== "trigger" &&
      !NON_ONCHAIN_TRIGGER_TYPES.has(triggerType) &&
      // The DeFi trigger reads a pool address of its own, not a saved
      // project contract, so the "save a contract" nudge does not apply.
      triggerType !== "defi_health_factor"
    );
  });

export interface EmailNodeIds {
  campaignIds: string[];
  designIds: string[];
}

/** The campaign / design ids the Send Email steps point at. */
export const collectEmailNodeIds = (nodes: Node[]): EmailNodeIds => {
  const campaignIds: string[] = [];
  const designIds: string[] = [];
  for (const n of nodes) {
    if (!isJsonObject(n.data)) continue;
    const campaignId = asString(n.data.campaignId);
    const designId = asString(n.data.designId);
    if (campaignId) campaignIds.push(campaignId);
    if (designId) designIds.push(designId);
  }
  return { campaignIds, designIds };
};
