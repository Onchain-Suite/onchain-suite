import { automationBuilderContractsService } from "./automation-builder-contracts.service";
import { request } from "./automation-http";
import type {
  AutomationBuilderResponse,
  AutomationWatchesResponse,
  BuilderValidationIssue,
  DesignEmailContent,
  NodeEmailEditorSession,
} from "./contracts";

export const automationBuilderService = {
  ...automationBuilderContractsService,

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
