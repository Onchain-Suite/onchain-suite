import { request } from "./automation-http";
import type { AutomationStatusUpdateBody } from "./contracts";
import type { AutomationPresendGraph, PresendResult } from "@/presend";

export const automationLifecycleService = {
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
};
