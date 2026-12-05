/**
 * Runtime trigger bodies and the per-node funnel
 * (`POST /automations/runtime/triggers/*`, `GET /automations/:id/flow-analytics`).
 */

/** Identity and payload fields every runtime trigger body may carry. */
export interface RuntimeTriggerBase {
  contactId?: string;
  email?: string;
  walletAddress?: string;
  sourceEventId?: string;
  payload?: Record<string, unknown>;
}

/** `segment-entered` and `list-joined` share this body. */
export interface SegmentTriggerBody extends RuntimeTriggerBase {
  segmentId: string;
}

export interface FormSubmittedTriggerBody extends RuntimeTriggerBase {
  formId: string;
}

export interface OnchainEventTriggerBody extends Omit<
  RuntimeTriggerBase,
  "contactId" | "email"
> {
  chain: string;
  event: string;
  contractAddress?: string;
  txHash?: string;
}

export interface EmailOpenedTriggerBody extends RuntimeTriggerBase {
  campaignId?: string;
  deliveryId?: string;
}

export interface HealthThresholdTriggerBody extends RuntimeTriggerBase {
  score: number;
}

/** One node's row in the flow funnel. */
export interface FlowAnalyticsNode {
  nodeId: string;
  type: string | null;
  reached: number;
  completed: number;
  skipped: number;
  failed: number;
  dropped: number;
}

/** `GET /automations/:id/flow-analytics`: per-node funnel plus overall. */
export interface FlowAnalytics {
  automationId: string;
  overall: { enrolled: number; completed: number; completionRate: number };
  nodes: FlowAnalyticsNode[];
}

export type AutomationRuntimeTriggerResponse = {
  matchedAutomations?: number;
  entries?: number;
  [key: string]: unknown;
};
