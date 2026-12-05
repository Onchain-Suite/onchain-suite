import { isJsonObject } from "@/lib/utils";

import { request } from "./automation-http";
import type {
  AutomationBuilderResponse,
  AutomationWatchesResponse,
  BuilderProjectContractsResponse,
  BuilderValidationIssue,
  ContractEventsResponse,
  DesignEmailContent,
  NodeEmailEditorSession,
  OnchainCatalogResponse,
  SubmitContractInterfaceParams,
  SubmitContractInterfaceResult,
  SubmittedInterface,
} from "./contracts";

export const automationBuilderService = {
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
    params: SubmitContractInterfaceParams,
    orgId?: string
  ) {
    return request<SubmitContractInterfaceResult>(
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

  /**
   * Events a specific contract emits (decoded from its recent on-chain logs),
   * for the trigger's Event dropdown. Backed lazily + cached server-side, with a
   * catalog fallback, so it's safe to fetch on contract-select.
   */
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
    return request<ContractEventsResponse>(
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
};
