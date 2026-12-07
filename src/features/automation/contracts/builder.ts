/** One trigger that published but registered no watch, so it will never fire.
 *  Persisted server-side (2026-08-31): it comes back from the automation detail,
 *  the builder load, both builder saves, discard and the status toggle - not
 *  only from the publish response - so the warning survives a reload. */
export type AutomationWatchSkip = {
  nodeId?: string;
  code?: string;
  reason?: string;
};

export type AutomationBuilderResponse = {
  automationId?: string;
  status?: string;
  triggerSpec?: unknown;
  version?: number | string;
  nodes?: unknown[];
  edges?: unknown[];
  settings?: unknown;
  updatedAt?: string;
  draftSavedAt?: string;
  builderWarnings?: unknown[];
  watchesSkipped?: AutomationWatchSkip[];
  [key: string]: unknown;
};

/** `GET /automations/{id}/nodes/{nodeId}/email-editor-session` - the hosted
 *  editor host, a design-scoped token, and the design id. */
export type NodeEmailEditorSession = {
  editorUrl?: string;
  token?: string;
  designId?: string;
  expiresAt?: string;
};

/** `GET /email-designs/{id}/email` - a node design's saved email. The builder
 *  reflects `subject`/`previewText` onto the node and stores `html` as the
 *  node's inline `body` so send_email sends it without a campaign/template. */
export type DesignEmailContent = {
  subject?: string;
  previewText?: string;
  html?: string;
  source?: { designId?: string };
  [key: string]: unknown;
};

/** One on-chain trigger's CURRENT subscription state, from
 *  `GET /automations/{id}/watches`. Distinct from `watchesSkipped`, which
 *  records what went wrong at the last sync: a watch can bind cleanly at
 *  publish and be marked `failed` by the reconciler later, and nothing else
 *  surfaces that. Treat anything but `live: true` as not firing. */
export type AutomationWatchTrigger = {
  nodeId: string;
  live: boolean;
  chain?: string;
  address?: string;
  topic0?: string;
  signature?: string | null;
  decodes?: boolean;
  actorPath?: string | null;
  watchStatus?: "active" | "draining" | "failed";
  /** null until the first event - and a stalled timestamp is the staleness
   *  signal for a subscription that quietly died. */
  lastEventAt?: string | null;
  lastError?: string | null;
  /** Set instead of the live fields when the trigger never bound. */
  code?: string;
  reason?: string;
};

export type AutomationWatchesResponse = {
  automationId?: string;
  status?: string;
  /** `"unavailable"` means the subscription read FAILED - not that nothing is
   *  subscribed. A missing live entry proves nothing in that state, so it must
   *  never render as a dead trigger. */
  subscriptions?: "known" | "unavailable" | string;
  triggers?: AutomationWatchTrigger[];
};

export type BuilderProjectContract = {
  chain: string;
  address: string;
  label?: string;
  icon?: string;
  foundational?: boolean;
  streaming?: boolean;
};

export type BuilderProjectContractsResponse = {
  defaultChain: string | null;
  defaultContract: { chain: string; address: string } | null;
  contracts: BuilderProjectContract[];
};

/** One issue from the builder `validate` endpoint. `nodeId` is set for
 *  node-scoped errors so the UI can point at the offending step; graph-level
 *  errors (empty flow, missing trigger) omit it. */
export type BuilderValidationIssue = {
  code?: string;
  message?: string;
  nodeId?: string;
};
