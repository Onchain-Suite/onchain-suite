import { request } from "./automation-http";
import type {
  AutomationRuntimeTriggerResponse,
  EmailOpenedTriggerBody,
  FormSubmittedTriggerBody,
  HealthThresholdTriggerBody,
  OnchainEventTriggerBody,
  SegmentTriggerBody,
} from "./contracts";

export const automationRuntimeService = {
  triggerSegmentEntered(body: SegmentTriggerBody, orgId?: string) {
    return request<AutomationRuntimeTriggerResponse>(
      {
        method: "POST",
        url: "/automations/runtime/triggers/segment-entered",
        data: body,
      },
      orgId
    );
  },

  triggerListJoined(body: SegmentTriggerBody, orgId?: string) {
    return request<AutomationRuntimeTriggerResponse>(
      {
        method: "POST",
        url: "/automations/runtime/triggers/list-joined",
        data: body,
      },
      orgId
    );
  },

  triggerFormSubmitted(body: FormSubmittedTriggerBody, orgId?: string) {
    return request<AutomationRuntimeTriggerResponse>(
      {
        method: "POST",
        url: "/automations/runtime/triggers/form-submitted",
        data: body,
      },
      orgId
    );
  },

  triggerOnchainEvent(body: OnchainEventTriggerBody, orgId?: string) {
    return request<AutomationRuntimeTriggerResponse>(
      {
        method: "POST",
        url: "/automations/runtime/triggers/onchain-event",
        data: body,
      },
      orgId
    );
  },

  triggerEmailOpened(body: EmailOpenedTriggerBody, orgId?: string) {
    return request<AutomationRuntimeTriggerResponse>(
      {
        method: "POST",
        url: "/automations/runtime/triggers/email-opened",
        data: body,
      },
      orgId
    );
  },

  triggerHealthThreshold(body: HealthThresholdTriggerBody, orgId?: string) {
    return request<AutomationRuntimeTriggerResponse>(
      {
        method: "POST",
        url: "/automations/runtime/triggers/health-threshold",
        data: body,
      },
      orgId
    );
  },
};
