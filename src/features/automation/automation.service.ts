import type { AxiosError, AxiosRequestConfig } from "axios";

import { apiClient } from "@/lib/api-client";
import { getSelectedOrganizationId, isJsonObject } from "@/lib/utils";

import type { EmailKindCounts, EntryListQuery } from "./contracts/stats";
import type { TemplateStep } from "./data/protocol-templates";
import { withApiErrorFields } from "./utils/builder-issues";
import type {
  AutomationPresendGraph,
  PresendResult,
} from "@/features/presend/contracts/presend";

const pickOrgId = (orgId?: string) =>
  orgId ?? getSelectedOrganizationId() ?? null;

const extractData = <T>(payload: unknown): T => {
  if (isJsonObject(payload) && "data" in payload) {
    return payload.data as T;
  }
  return payload as T;
};

/**
 * `extractData` for a paged list. The backend's response interceptor hoists a
 * handler's pagination `meta` out of `data` to the envelope's top level
 * (`{ success, data: { items }, meta }`), so unwrapping `data` alone drops
 * the page count and the entries filter echo (`meta.filters`). Put it back.
 */
const extractPaged = <T>(payload: unknown): T => {
  if (!isJsonObject(payload) || !("data" in payload)) return payload as T;
  const data = isJsonObject(payload.data)
    ? payload.data
    : { items: payload.data };
  return (
    "meta" in payload && payload.meta !== undefined
      ? { ...data, meta: payload.meta }
      : data
  ) as T;
};

const request = async <T>(
  config: AxiosRequestConfig,
  orgId?: string,
  { keepMeta = false }: { keepMeta?: boolean } = {}
): Promise<T> => {
  const resolvedOrgId = pickOrgId(orgId);
  const headers = {
    ...(config.headers ?? {}),
    ...(resolvedOrgId ? { "x-org-id": resolvedOrgId } : {}),
    "x-onchain-silent-error": "1",
  };

  try {
    const res = await apiClient.request<T>({ ...config, headers });
    return keepMeta ? extractPaged<T>(res.data) : extractData<T>(res.data);
  } catch (e) {
    const err = e as AxiosError<unknown>;
    const data = err.response?.data;
    const nestedError =
      isJsonObject(data) && isJsonObject(data.error) ? data.error : undefined;
    const message = isJsonObject(nestedError)
      ? nestedError.message
      : isJsonObject(data)
        ? data.message
        : typeof data === "string"
          ? data
          : (err.message ?? "Automations request failed");
    // Keep the structured payload on the Error. Flattening to a string threw
    // away `code` and the `errors[]`/`warnings[]` the builder returns with
    // AUTOMATION_BUILDER_INVALID - which is why a rejected graph could only be
    // reported as "Automation builder graph is invalid", with no way to tell
    // the user WHICH step was wrong.
    throw withApiErrorFields(new Error(String(message), { cause: e }), {
      code:
        isJsonObject(nestedError) && typeof nestedError.code === "string"
          ? nestedError.code
          : isJsonObject(data) && typeof data.code === "string"
            ? data.code
            : undefined,
      details: isJsonObject(nestedError) ? nestedError.details : undefined,
      body: data,
    });
  }
};

export type AutomationsStatus =
  "draft" | "active" | "paused" | "archived" | string;

export type AutomationsListParams = {
  status?: "draft" | "active" | "paused" | string;
  tab?: "drafts" | string;
  search?: string;
  page?: number;
  limit?: number;
};

export type AutomationsSearchParams = {
  q?: string;
  page?: number;
  limit?: number;
};

export type AutomationsCountsResponse = {
  active: number;
  drafts: number;
  templates: number;
};

export type AutomationsMetricsResponse = {
  active: number;
  /** Enrolments in the last 30 days. */
  entries: number;
  /** Enrolments that reached the end of their flow. */
  completed: number;
  /** `completed / entries`, served by the backend. */
  completionRate: number;
  conversions: number;
  /** Attributed revenue; null when it is unknown (shown as "-", never $0). */
  revenue: number | null;
  /** Double-opt-in confirmation emails sent in the last 30 days (incl. re-sends). */
  optInEmailsSent?: number;
  /**
   * Distinct contacts enrolled in any automation in the 30-day window, by
   * email kind. Null when the backend could not count; absent on an older one.
   */
  emailKinds?: EmailKindCounts | null;
};

/**
 * `GET /automations/:id/stats/revenue`. Revenue and average order value are
 * null when unknown (a conversion the backend could not value), which the UI
 * shows as "-", never $0. The other fields are absent on an older backend.
 */
export type AutomationRevenueStats = {
  revenue?: number | null;
  averageOrderValue?: number | null;
  currency?: string;
  orders?: number;
  unknownValueConversions?: number;
  [key: string]: unknown;
};

/** One day of the org-wide automation trend. `date` is a UTC `YYYY-MM-DD`. */
export type AutomationTimeSeriesPoint = {
  date: string;
  entries: number;
  delivered: number;
  opened: number;
  clicked: number;
};

export type AutomationTimeSeriesResponse = {
  period: string;
  days: number;
  series: AutomationTimeSeriesPoint[];
};

export type AutomationTimeSeriesPeriod = "7days" | "30days" | "90days";

export type AutomationsCreateBody = {
  name: string;
  description?: string;
  triggerSpec?: unknown;
  trigger?: unknown;
  flowGraph?: unknown;
  builder?: unknown;
  steps?: unknown;
};

export type AutomationsCreateResponse = {
  automationId: string;
  status: "draft" | string;
};

/**
 * The AI "Describe it" response: a plain-language Loop turned into the SAME
 * step DSL a Protocol Play uses, so the client runs it through the identical,
 * proven `buildProtocolAutomation` graph builder (no graph-shape drift between
 * AI output and hand-authored templates). Every `steps[].triggerPreset` is
 * validated server-side against the real runtime trigger catalog.
 */
export type DescribeAutomationResponse = {
  name: string;
  description: string;
  steps: TemplateStep[];
  /** Non-fatal notes, e.g. a field left blank for the user to fill. */
  warnings?: string[];
};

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

export type AutomationRuntimeTriggerResponse = {
  matchedAutomations?: number;
  entries?: number;
  [key: string]: unknown;
};

export type AutomationStatusUpdateBody = {
  status: "active" | "paused" | "draft" | "archived" | string;
  /**
   * Pre-send acknowledgement: every current warn code. Only read when the
   * request turns an automation ACTIVE (or changes a live Send Email step);
   * otherwise ignored.
   */
  acknowledgedWarnings?: string[];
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

export type OnchainCatalogDefinition = {
  id: string;
  label: string;
  description?: string;
  chainFamily: string;
  standard?: string;
  eventName?: string;
  topic0?: string;
  topic0s?: string[];
  aliases?: string[];
  programIds?: string[];
  instructionNames?: string[];
  categories?: string[];
  defaultConfig?: Record<string, unknown>;
};

/** One issue from the builder `validate` endpoint. `nodeId` is set for
 *  node-scoped errors so the UI can point at the offending step; graph-level
 *  errors (empty flow, missing trigger) omit it. */
export type BuilderValidationIssue = {
  code?: string;
  message?: string;
  nodeId?: string;
};

export type OnchainCatalogResponse = {
  source: string;
  /** All supported networks from the backend registry - the chain picker's
   *  source of truth. `slug` is the stored value (the runtime resolves it).
   *  `testnet` lets the picker group mainnets and testnets separately. */
  chains?: {
    slug: string;
    label: string;
    family: string;
    testnet?: boolean;
  }[];
  chainFamilies: { id: string; label: string; chains: string[] }[];
  definitions: OnchainCatalogDefinition[];
};

/** One selectable event, with how we know about it. */
export interface ContractEventOption {
  value: string;
  label: string;
  topic0?: string;
  signature?: string;
  /**
   * `abi` - from a verified ABI, so the list is COMPLETE.
   * `directory` - an unverified contract's topic, named by reverse lookup.
   * `observed` - seen emitted, but unnamed.
   * `catalog` - a well-known event, offered before a contract is chosen.
   */
  provenance?: "abi" | "directory" | "observed" | "catalog";
  recentCount?: number;
}

/**
 * Whether a preset trigger can fire on the chosen contract.
 *
 * Exactly three answers and no maybes - see the backend note. Only `confirmed`
 * justifies telling the user the trigger is ready; the other two must show the
 * event picker instead.
 */
/**
 * One of the org's OTHER saved contracts that CAN fire the chosen preset.
 *
 * Returned only when the chosen contract cannot - a confirmed preset needs no
 * alternative, and offering one would imply the choice was wrong.
 */
export interface ContractSuggestion {
  chain: string | null;
  address: string;
  label?: string;
  /** The wanted event this contract actually emits. */
  event: string;
  /** Ready to display: says what to switch to and why. */
  reason: string;
  /** False when accepting it also changes the trigger's chain. */
  sameChain: boolean;
}

/**
 * A contract found ON CHAIN that emits the wanted event in the same
 * transactions as the one the user chose - but which they have NOT saved.
 *
 * Distinct from ContractSuggestion because the provenance changes what the UI
 * may claim. A saved contract is something they already told us about; this is
 * an inference from co-occurrence, and co-occurrence is not causation. It has
 * to read as "we found this, is it right?" rather than as a fact.
 */
export interface DiscoveredContract {
  address: string;
  topic0: string;
  /** Transactions (of those sampled) where it emitted the event. */
  transactions: number;
  /** How many transactions were sampled. */
  sampled: number;
  /** transactions / sampled. 1.0 means every single one. */
  consistency: number;
}

export interface PresetEventMatch {
  triggerType: string;
  status: "confirmed" | "mismatch" | "unconfirmed";
  expects: string[];
  /** The concrete event, when confirmed - store THIS, not the preset name. */
  resolvedEvent: { name: string; signature?: string; topic0?: string } | null;
  /** Everything the contract emits, to pick from when not confirmed. */
  options: ContractEventOption[];
  message: string;
}

/** What `GET .../contracts/interface` returns. */
export type SubmittedInterface =
  | { submitted: false }
  | {
      submitted: true;
      family: "evm" | "solana";
      contractName: string | null;
      events: {
        name: string;
        signature?: string;
        topic0?: string;
        discriminator?: string;
      }[];
      instructions: string[];
      eventCount: number;
    };

export const automationService = {
  listAutomations(
    params?: AutomationsListParams,
    orgId?: string,
    options?: { signal?: AbortSignal }
  ) {
    return request<
      | { items?: unknown[]; meta?: unknown }
      | { data?: unknown[]; meta?: unknown }
      | unknown[]
    >(
      { method: "GET", url: "/automations", params, signal: options?.signal },
      orgId
    );
  },

  searchAutomations(params?: AutomationsSearchParams, orgId?: string) {
    return request<{ items?: unknown[]; meta?: unknown } | unknown[]>(
      { method: "GET", url: "/automations/search", params },
      orgId
    );
  },

  getCounts(orgId?: string) {
    return request<AutomationsCountsResponse>(
      { method: "GET", url: "/automations/counts" },
      orgId
    );
  },

  getMetrics(orgId?: string) {
    return request<AutomationsMetricsResponse>(
      { method: "GET", url: "/automations/metrics" },
      orgId
    );
  },

  /** Org-wide daily enrolments + email engagement for the Stats tab trend. */
  getMetricsTimeSeries(
    period: AutomationTimeSeriesPeriod,
    options?: { signal?: AbortSignal },
    orgId?: string
  ) {
    return request<AutomationTimeSeriesResponse>(
      {
        method: "GET",
        url: "/automations/metrics/time-series",
        params: { period },
        signal: options?.signal,
      },
      orgId
    );
  },

  createAutomation(body: AutomationsCreateBody, orgId?: string) {
    return request<AutomationsCreateResponse>(
      { method: "POST", url: "/automations", data: body },
      orgId
    );
  },

  /**
   * Turn a natural-language description into a draft Loop (the step DSL). The
   * call is AI-backed and credit-gated, so it carries a longer timeout. The
   * caller feeds the returned `steps` into `buildProtocolAutomation`.
   */
  describeAutomation(prompt: string, orgId?: string) {
    return request<DescribeAutomationResponse>(
      {
        method: "POST",
        url: "/automations/describe",
        data: { prompt },
        timeout: 60_000,
      },
      orgId
    );
  },

  getAutomation(automationId: string, orgId?: string) {
    return request<Record<string, unknown>>(
      { method: "GET", url: `/automations/${automationId}` },
      orgId
    );
  },

  updateAutomation(
    automationId: string,
    body: Record<string, unknown>,
    orgId?: string
  ) {
    return request<Record<string, unknown>>(
      { method: "PUT", url: `/automations/${automationId}`, data: body },
      orgId
    );
  },

  updateAutomationStatus(
    automationId: string,
    body: AutomationStatusUpdateBody,
    orgId?: string
  ) {
    return request<Record<string, unknown>>(
      { method: "PUT", url: `/automations/${automationId}/status`, data: body },
      orgId
    );
  },

  /**
   * Run the pre-send check without changing anything, on the graph the gated
   * route would check: `draft` for publish, `saved` for resuming / turning on
   * an existing graph. Same evaluator as the gate, so a clean result here
   * means the activation will not be refused for content (the call itself
   * still answers authoritatively).
   */
  getPresendCheck(
    automationId: string,
    graph: AutomationPresendGraph = "draft",
    orgId?: string
  ) {
    return request<PresendResult>(
      {
        method: "GET",
        url: `/automations/${automationId}/presend-check`,
        params: { graph },
      },
      orgId
    );
  },

  /**
   * Make the draft live. Gated by the pre-send check: 409
   * PRESEND_ACK_REQUIRED (resend with every warn code) or 422 PRESEND_BLOCKED.
   */
  publishAutomation(
    automationId: string,
    orgId?: string,
    acknowledgedWarnings?: string[]
  ) {
    return request<Record<string, unknown>>(
      {
        method: "POST",
        url: `/automations/${automationId}/publish`,
        ...(acknowledgedWarnings ? { data: { acknowledgedWarnings } } : {}),
      },
      orgId
    );
  },

  /**
   * Run a DeFi Health Factor (`defi_health_factor`) trigger NOW, ignoring its
   * 30-minute schedule. Editor+. This is the lending trigger (pool + threshold),
   * NOT the contact-score `health_threshold` trigger, which is a different type
   * ingested via `/automations/runtime/triggers/health-threshold`.
   *
   * `positionsRead` and `crossings` are both meaningful (docs/backend.md):
   * `positionsRead: 0` = nothing read (wrong pool/chain, or no contact has a
   * wallet); `positionsRead > 0, crossings: 0` = reading fine, nothing crossed
   * the threshold this run.
   */
  runHealthFactorNow(automationId: string, orgId?: string) {
    return request<
      {
        automationId?: string;
        positionsRead?: number;
        crossings?: number;
      } & Record<string, unknown>
    >(
      {
        method: "POST",
        url: `/automations/${automationId}/defi/health-factor/run`,
      },
      orgId
    );
  },

  duplicateAutomation(automationId: string, orgId?: string) {
    return request<{ automationId?: string } & Record<string, unknown>>(
      { method: "POST", url: `/automations/${automationId}/duplicate` },
      orgId
    );
  },

  deleteAutomation(automationId: string, orgId?: string) {
    return request<Record<string, unknown>>(
      { method: "DELETE", url: `/automations/${automationId}` },
      orgId
    );
  },

  getLastEdited(automationId: string, orgId?: string) {
    return request<{ lastEditedAt?: string } & Record<string, unknown>>(
      { method: "GET", url: `/automations/${automationId}/last-edited` },
      orgId
    );
  },

  listTemplates(orgId?: string) {
    return request<{ items?: unknown[] } | unknown[]>(
      { method: "GET", url: "/automations/templates" },
      orgId
    );
  },

  getTemplate(templateId: string, orgId?: string) {
    return request<Record<string, unknown>>(
      { method: "GET", url: `/automations/templates/${templateId}` },
      orgId
    );
  },

  applyTemplate(templateId: string, orgId?: string) {
    return request<{ automationId?: string } & Record<string, unknown>>(
      {
        method: "POST",
        url: `/automations/templates/${templateId}/apply`,
      },
      orgId
    );
  },

  getBuilder(automationId: string, orgId?: string) {
    return request<AutomationBuilderResponse>(
      { method: "GET", url: `/automations/${automationId}/builder` },
      orgId
    );
  },

  saveBuilder(
    automationId: string,
    body: Record<string, unknown>,
    orgId?: string
  ) {
    return request<AutomationBuilderResponse>(
      {
        method: "PUT",
        url: `/automations/${automationId}/builder`,
        data: body,
      },
      orgId
    );
  },

  saveBuilderDraft(
    automationId: string,
    body: Record<string, unknown>,
    orgId?: string
  ) {
    return request<AutomationBuilderResponse>(
      {
        method: "PUT",
        url: `/automations/${automationId}/builder/draft`,
        data: body,
      },
      orgId
    );
  },

  /**
   * Open an editor session for a Send Email node's standalone design. Unlike the
   * campaign editor this creates no Campaign and no reusable Template: the design
   * lives on the node. Returns the editor host + a design-scoped token + the
   * design id (stable per automation+node, so re-opening edits it in place).
   */
  createNodeEmailEditorSession(
    automationId: string,
    nodeId: string,
    orgId?: string
  ) {
    return request<NodeEmailEditorSession>(
      {
        method: "GET",
        url: `/automations/${automationId}/nodes/${encodeURIComponent(
          nodeId
        )}/email-editor-session`,
      },
      orgId
    );
  },

  /** Read a node design's saved email (subject/preview + content) to reflect it
   *  back onto the Send Email node after the user builds it. */
  getDesignEmail(designId: string, orgId?: string) {
    return request<DesignEmailContent>(
      { method: "GET", url: `/email-designs/${designId}/email` },
      orgId
    );
  },

  validateBuilder(
    automationId: string,
    body: Record<string, unknown>,
    orgId?: string
  ) {
    return request<
      {
        errors?: BuilderValidationIssue[];
        warnings?: BuilderValidationIssue[];
      } & Record<string, unknown>
    >(
      {
        method: "POST",
        url: `/automations/${automationId}/builder/validate`,
        data: body,
      },
      orgId
    );
  },

  discardBuilder(automationId: string, orgId?: string) {
    return request<AutomationBuilderResponse>(
      { method: "POST", url: `/automations/${automationId}/builder/discard` },
      orgId
    );
  },

  resetBuilder(automationId: string, orgId?: string) {
    return request<AutomationBuilderResponse>(
      { method: "POST", url: `/automations/${automationId}/builder/reset` },
      orgId
    );
  },

  getBuilderProjectContracts(orgId?: string) {
    return request<BuilderProjectContractsResponse>(
      { method: "GET", url: "/automations/builder/project-contracts" },
      orgId
    );
  },

  getOnchainCatalog(orgId?: string) {
    return request<OnchainCatalogResponse>(
      { method: "GET", url: "/automations/builder/onchain/catalog" },
      orgId
    );
  },

  /**
   * Events a specific contract emits (decoded from its recent on-chain logs),
   * for the trigger's Event dropdown. Backed lazily + cached server-side, with a
   * catalog fallback, so it's safe to fetch on contract-select.
   */
  /**
   * Whether an ABI or IDL has already been submitted for an address.
   *
   * Absence is `{ submitted: false }`, not a 404 - nobody having submitted one
   * is the normal answer for most addresses, and branching on a status code
   * for the common case goes wrong eventually.
   */
  getContractInterface(chain: string, address: string, orgId?: string) {
    return request<SubmittedInterface>(
      {
        method: "GET",
        url: "/automations/builder/contracts/interface",
        params: { chain, address },
      },
      orgId
    );
  },

  /**
   * Submit an ABI (EVM) or IDL (Solana) for an address.
   *
   * Stored per (chain, address) and SHARED across organisations - an ABI is
   * public information about a public address, so this fixes the contract for
   * everyone watching it, not just for us. The response says `shared: true`
   * and the UI should repeat that, because it is surprising.
   */
  submitContractInterface(
    params: {
      chain: string;
      address: string;
      artifact: unknown;
      family: "evm" | "solana";
    },
    orgId?: string
  ) {
    return request<{
      chain: string;
      address: string;
      family: "evm" | "solana";
      contractName: string | null;
      events: {
        name: string;
        signature?: string;
        topic0?: string;
        discriminator?: string;
      }[];
      instructions: string[];
      shared: boolean;
    }>(
      {
        method: "POST",
        url: "/automations/builder/contracts/interface",
        data:
          params.family === "solana"
            ? {
                chain: params.chain,
                address: params.address,
                idl: params.artifact,
              }
            : {
                chain: params.chain,
                address: params.address,
                abi: params.artifact,
              },
      },
      orgId
    );
  },

  getContractEvents(
    chain: string,
    address: string,
    orgId?: string,
    // Pass the PRESET trigger type to get `presetMatch` back: whether that
    // preset can actually fire on this contract. Presets match on EVENT NAME
    // (`Transfer`, `Approval`, `Liquidate`), so a protocol with custom events
    // matches nothing - the trigger publishes, registers, reports live, and is
    // silent forever. This is the last point at which that is visible.
    triggerType?: string
  ) {
    return request<{
      events: ContractEventOption[];
      // A chosen contract resolves to its own events; `empty`/`unavailable`/
      // `unsupported` describe why there are none. `catalog` is only the
      // no-contract browse list.
      source: "live" | "empty" | "unavailable" | "unsupported" | "catalog";
      presetMatch?: PresetEventMatch;
      suggestions?: ContractSuggestion[];
      discovered?: DiscoveredContract[];
    }>(
      {
        method: "GET",
        url: "/automations/builder/onchain/contract-events",
        params: triggerType
          ? { chain, address, triggerType }
          : { chain, address },
      },
      orgId
    );
  },

  /**
   * `GET /events/catalog` - distinct Custom Events API event names from the
   * last 30 days, for app_event trigger autocomplete (docs/backend.md
   * 2026-07-21). Ingestion itself is server-to-server (`POST /events`,
   * secret-key auth) - the dashboard only ever reads the catalog.
   */
  async getEventsCatalog(orgId?: string): Promise<string[]> {
    const payload = await request<unknown>(
      { method: "GET", url: "/events/catalog" },
      orgId
    );
    const root = isJsonObject(payload) ? payload : {};
    const list = Array.isArray(payload)
      ? payload
      : Array.isArray(root.items)
        ? root.items
        : Array.isArray(root.events)
          ? root.events
          : Array.isArray(root.names)
            ? root.names
            : [];
    return list
      .map((entry) =>
        typeof entry === "string"
          ? entry
          : isJsonObject(entry) && typeof entry.name === "string"
            ? entry.name
            : isJsonObject(entry) && typeof entry.event === "string"
              ? entry.event
              : null
      )
      .filter((name): name is string => Boolean(name && name.length > 0));
  },

  listTriggerTypes(orgId?: string) {
    return request<{ items?: unknown[] } | unknown[]>(
      { method: "GET", url: "/automations/builder/triggers" },
      orgId
    );
  },

  getTriggerSchema(triggerType: string, orgId?: string) {
    return request<Record<string, unknown>>(
      { method: "GET", url: `/automations/builder/triggers/${triggerType}` },
      orgId
    );
  },

  /**
   * What the automation is subscribed to RIGHT NOW - the only way to see a
   * watch the reconciler marked `failed` after a clean publish.
   */
  getWatches(automationId: string, orgId?: string) {
    return request<AutomationWatchesResponse>(
      { method: "GET", url: `/automations/${automationId}/watches` },
      orgId
    );
  },

  listActionTypes(orgId?: string) {
    return request<{ items?: unknown[] } | unknown[]>(
      { method: "GET", url: "/automations/builder/actions" },
      orgId
    );
  },

  getActionSchema(actionType: string, orgId?: string) {
    return request<Record<string, unknown>>(
      { method: "GET", url: `/automations/builder/actions/${actionType}` },
      orgId
    );
  },

  listBuilderEmailTemplates(orgId?: string) {
    return request<{ items?: unknown[] } | unknown[]>(
      { method: "GET", url: "/automations/builder/email-templates" },
      orgId
    );
  },

  previewAutomation(
    automationId: string,
    body: Record<string, unknown>,
    orgId?: string
  ) {
    return request<Record<string, unknown>>(
      {
        method: "POST",
        url: `/automations/${automationId}/preview`,
        data: body,
      },
      orgId
    );
  },

  triggerSegmentEntered(
    body: {
      segmentId: string;
      contactId?: string;
      email?: string;
      walletAddress?: string;
      sourceEventId?: string;
      payload?: Record<string, unknown>;
    },
    orgId?: string
  ) {
    return request<AutomationRuntimeTriggerResponse>(
      {
        method: "POST",
        url: "/automations/runtime/triggers/segment-entered",
        data: body,
      },
      orgId
    );
  },

  triggerListJoined(
    body: {
      segmentId: string;
      contactId?: string;
      email?: string;
      walletAddress?: string;
      sourceEventId?: string;
      payload?: Record<string, unknown>;
    },
    orgId?: string
  ) {
    return request<AutomationRuntimeTriggerResponse>(
      {
        method: "POST",
        url: "/automations/runtime/triggers/list-joined",
        data: body,
      },
      orgId
    );
  },

  triggerFormSubmitted(
    body: {
      formId: string;
      contactId?: string;
      email?: string;
      walletAddress?: string;
      sourceEventId?: string;
      payload?: Record<string, unknown>;
    },
    orgId?: string
  ) {
    return request<AutomationRuntimeTriggerResponse>(
      {
        method: "POST",
        url: "/automations/runtime/triggers/form-submitted",
        data: body,
      },
      orgId
    );
  },

  triggerOnchainEvent(
    body: {
      chain: string;
      event: string;
      walletAddress?: string;
      contractAddress?: string;
      txHash?: string;
      sourceEventId?: string;
      payload?: Record<string, unknown>;
    },
    orgId?: string
  ) {
    return request<AutomationRuntimeTriggerResponse>(
      {
        method: "POST",
        url: "/automations/runtime/triggers/onchain-event",
        data: body,
      },
      orgId
    );
  },

  triggerEmailOpened(
    body: {
      campaignId?: string;
      deliveryId?: string;
      contactId?: string;
      email?: string;
      walletAddress?: string;
      sourceEventId?: string;
      payload?: Record<string, unknown>;
    },
    orgId?: string
  ) {
    return request<AutomationRuntimeTriggerResponse>(
      {
        method: "POST",
        url: "/automations/runtime/triggers/email-opened",
        data: body,
      },
      orgId
    );
  },

  triggerHealthThreshold(
    body: {
      score: number;
      contactId?: string;
      email?: string;
      walletAddress?: string;
      sourceEventId?: string;
      payload?: Record<string, unknown>;
    },
    orgId?: string
  ) {
    return request<AutomationRuntimeTriggerResponse>(
      {
        method: "POST",
        url: "/automations/runtime/triggers/health-threshold",
        data: body,
      },
      orgId
    );
  },

  getStatsOverview(automationId: string, orgId?: string) {
    return request<Record<string, unknown>>(
      { method: "GET", url: `/automations/${automationId}/stats` },
      orgId
    );
  },

  /** Per-node funnel (reached / completed / dropped) + overall enrolled → completed. */
  getFlowAnalytics(automationId: string, orgId?: string) {
    return request<{
      automationId: string;
      overall: { enrolled: number; completed: number; completionRate: number };
      nodes: {
        nodeId: string;
        type: string | null;
        reached: number;
        completed: number;
        skipped: number;
        failed: number;
        dropped: number;
      }[];
    }>(
      { method: "GET", url: `/automations/${automationId}/flow-analytics` },
      orgId
    );
  },

  /**
   * Per-message delivery counts keyed by node. Read it through
   * `readMessageStatsPayload`: older backends send a bare array or
   * `{ messages }` without the `engagementAvailable` flag.
   */
  getMessageStats(
    automationId: string,
    orgId?: string,
    options?: { signal?: AbortSignal }
  ) {
    type MessageNodeStats = {
      nodeId: string;
      /** "email" | "inapp" | ... (newer backends). */
      channel?: string;
      sent: number;
      delivered: number;
      opened: number;
      /** In-app only; equals `opened`. */
      viewed?: number;
      clicked: number;
      bounced: number;
      failed: number;
      engagementAvailable?: boolean;
    };
    return request<
      | MessageNodeStats[]
      | {
          messages: MessageNodeStats[];
          /** False when delivered / opened / clicked are not tracked. */
          engagementAvailable?: boolean;
        }
    >(
      {
        method: "GET",
        url: `/automations/${automationId}/stats/messages`,
        signal: options?.signal,
      },
      orgId
    );
  },

  getStatsPreview(automationId: string, orgId?: string) {
    return request<Record<string, unknown>>(
      { method: "GET", url: `/automations/${automationId}/stats/preview` },
      orgId
    );
  },

  /**
   * `emailKind` / `event` / `eventScope` narrow the series on a backend that
   * supports them (onchain-backend #1115); an older one ignores them and the
   * chart shows every entry. `from`/`to` are never sent: the series keeps
   * `period`, and the spike window only narrows the entries list.
   */
  getStatsTimeSeries(
    automationId: string,
    params?: {
      period?: "7days" | "30days" | "90days" | string;
      emailKind?: string;
      event?: string;
      eventScope?: string;
    },
    orgId?: string
  ) {
    return request<Record<string, unknown>>(
      {
        method: "GET",
        url: `/automations/${automationId}/stats/time-series`,
        params,
      },
      orgId
    );
  },

  getStatsPaths(automationId: string, orgId?: string) {
    return request<Record<string, unknown>>(
      { method: "GET", url: `/automations/${automationId}/stats/paths` },
      orgId
    );
  },

  listStatsEntries(
    automationId: string,
    params?: EntryListQuery,
    orgId?: string
  ) {
    return request<Record<string, unknown>>(
      {
        method: "GET",
        url: `/automations/${automationId}/stats/entries`,
        params,
      },
      orgId,
      { keepMeta: true }
    );
  },

  /** Filter counts for the entries table. Read with `readEntryFacets`. */
  getStatsEntryFacets(
    automationId: string,
    params?: { from?: string; to?: string },
    orgId?: string
  ) {
    return request<unknown>(
      {
        method: "GET",
        url: `/automations/${automationId}/stats/entry-facets`,
        params,
      },
      orgId
    );
  },

  getStatsEntryDetails(automationId: string, entryId: string, orgId?: string) {
    return request<Record<string, unknown>>(
      {
        method: "GET",
        url: `/automations/${automationId}/stats/entries/${entryId}`,
      },
      orgId
    );
  },

  getStatsRevenue(automationId: string, orgId?: string) {
    return request<AutomationRevenueStats>(
      { method: "GET", url: `/automations/${automationId}/stats/revenue` },
      orgId
    );
  },

  getPerformance(automationId: string, orgId?: string) {
    return request<Record<string, unknown>>(
      { method: "GET", url: `/automations/${automationId}/performance` },
      orgId
    );
  },
};
