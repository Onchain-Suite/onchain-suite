import { isJsonObject } from "@/lib/utils";

import {
  ACTION_NODE_RENDERER,
  OFFCHAIN_CAMPAIGN_TRIGGER_TYPES,
  OFFCHAIN_FORM_TRIGGER_TYPES,
  OFFCHAIN_LIST_TRIGGER_TYPES,
  OFFCHAIN_TAG_TRIGGER_TYPES,
} from "@/automation/constants/builder";
import type { Node } from "@/automation/types/flow-graph";
import {
  GENERIC_ONCHAIN_TRIGGER_TYPES,
  ON_CHAIN_TRIGGER_TYPES,
  TRIGGER_NODE_TYPES,
} from "@/automation/utils/builder-catalog-triggers";
import { asString, pickText } from "@/automation/utils/coerce";
import { canRunLendingHealthFactorNow } from "@/automation/utils/run-now";

export type { RuntimeTriggerType } from "@/automation/utils/builder-selection-runtime";
export { runtimeTriggerTypeFor } from "@/automation/utils/builder-selection-runtime";

export type TriggerResource = "list" | "tag" | "campaign" | "form";

/** What the settings panel needs to know about the selected step. */
export interface StepSelection {
  /** The node's config blob (`{}` when nothing is selected). */
  data: Record<string, unknown>;
  /** Tag node: a string[] (with `tag` mirroring the first for legacy reads). */
  tags: string[];
  isTrigger: boolean;
  isEmail: boolean;
  isBranch: boolean;
  isInapp: boolean;
  isTelegram: boolean;
  isWebhook: boolean;
  isDispatch: boolean;
  isTag: boolean;
  isList: boolean;
  isWait: boolean;
  /** Tag/List panels are shared by add and remove; copy differs for remove. */
  isRemoveTag: boolean;
  isRemoveFromList: boolean;
  /** Action nodes own a panel, so the generic schema dump is hidden for them. */
  hasDedicatedPanel: boolean;
  /** The backend schema key for this step (`onchain_event`, `wait`, ...). */
  schemaType: string;
  isDefiHealthTrigger: boolean;
  triggerIsOnchain: boolean;
  triggerHasImpliedEvent: boolean;
  /** Off-chain triggers that are really "which <resource>?". */
  triggerResource: TriggerResource | null;
}

const NO_SELECTION: Record<string, unknown> = {};

/** Which resource an off-chain trigger asks the user to pick, if any. */
export const triggerResourceFor = (
  schemaType: string
): TriggerResource | null => {
  if (OFFCHAIN_LIST_TRIGGER_TYPES.has(schemaType)) return "list";
  if (OFFCHAIN_TAG_TRIGGER_TYPES.has(schemaType)) return "tag";
  if (OFFCHAIN_CAMPAIGN_TRIGGER_TYPES.has(schemaType)) return "campaign";
  if (OFFCHAIN_FORM_TRIGGER_TYPES.has(schemaType)) return "form";
  return null;
};

/**
 * Classify the selected node: which config blocks its panel shows. Recognizes
 * triggers / email nodes by either the drag renderer key OR the canonical
 * backend type, so loaded templates get the bespoke config blocks.
 */
export const describeSelection = (node: Node | null): StepSelection => {
  const data = isJsonObject(node?.data)
    ? (node.data as Record<string, unknown>)
    : NO_SELECTION;
  const type = asString(node?.type);

  const tags = Array.isArray(data.tags)
    ? (data.tags as unknown[]).map(asString).filter(Boolean)
    : asString(data.tag)
      ? [asString(data.tag)]
      : [];

  const isTrigger =
    TRIGGER_NODE_TYPES.has(type) ||
    TRIGGER_NODE_TYPES.has(asString(data.triggerType));
  const isEmail =
    node?.type === "email" ||
    node?.type === "send_email" ||
    asString(data.actionType) === "send_email";
  const isBranch =
    node?.type === "branch" ||
    asString(data.nodeType) === "branch" ||
    asString(data.actionType) === "branch" ||
    asString(data.type) === "branch";

  // Normalize the node to its action renderer so each action type gets its
  // own config block (send_inapp → "inapp", add_to_list → "list", …).
  const renderer = ACTION_NODE_RENDERER[type] ?? type;
  const actionType =
    ACTION_NODE_RENDERER[asString(data.actionType)] ??
    asString(data.actionType);
  const is = (key: string) => renderer === key || actionType === key;
  const isInapp = is("inapp");
  const isTelegram = is("telegram");
  const isWebhook = is("webhook");
  const isDispatch = is("dispatch");
  const isTag = is("tag");
  const isList = is("list");
  const isWait = is("wait");

  // The canonical actionType is what tells add from remove.
  const canonicalActionType =
    asString(data.actionType) || asString(data.nodeType);

  const schemaType = pickText(
    data.nodeType,
    data.triggerType,
    data.actionType,
    data.type,
    node?.type
  );

  // The DeFi lending "Health Factor Crossed" trigger is the one trigger that
  // can be run on demand, and it owns its own pool/threshold/chain panel. NOT
  // `health_threshold` (a contact-score trigger); `canRunLendingHealthFactorNow`
  // is the tested guard that keeps the two from being conflated.
  const isDefiHealthTrigger =
    isTrigger && canRunLendingHealthFactorNow(schemaType);
  // On-chain triggers ask for a contract; only the GENERIC on-chain trigger
  // also asks for a raw event. The DeFi trigger is grouped on-chain but
  // configured by pool + threshold, so it is excluded here.
  const triggerIsOnchain =
    isTrigger && ON_CHAIN_TRIGGER_TYPES.has(schemaType) && !isDefiHealthTrigger;
  const triggerHasImpliedEvent =
    triggerIsOnchain && !GENERIC_ONCHAIN_TRIGGER_TYPES.has(schemaType);
  const triggerResource =
    isTrigger && !triggerIsOnchain && !isDefiHealthTrigger
      ? triggerResourceFor(schemaType)
      : null;

  return {
    data,
    tags,
    isTrigger,
    isEmail,
    isBranch,
    isInapp,
    isTelegram,
    isWebhook,
    isDispatch,
    isTag,
    isList,
    isWait,
    isRemoveTag: canonicalActionType === "remove_tag",
    isRemoveFromList: canonicalActionType === "remove_from_list",
    hasDedicatedPanel:
      isEmail ||
      isInapp ||
      isTelegram ||
      isWebhook ||
      isDispatch ||
      isTag ||
      isList ||
      isWait ||
      isBranch,
    schemaType,
    isDefiHealthTrigger,
    triggerIsOnchain,
    triggerHasImpliedEvent,
    triggerResource,
  };
};
