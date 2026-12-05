import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useRef, useState } from "react";

import { automationService } from "../automation.service";
import { AUTOMATION_TOAST_MS } from "../constants/automation-list";
import { automationIdFrom } from "../utils/automation-list-actions";
import {
  buildProtocolAutomation,
  type ProtocolTemplate,
} from "@/automation/data/protocol-templates";
import type { Automation } from "@/automation/types";
import {
  isPresendStopped,
  requestErrorMessage,
  usePresendGate,
} from "@/presend";

export interface AutomationToast {
  show: boolean;
  message: string;
  type: "success" | "error";
}

interface UseAutomationListActionsArgs {
  onDuplicated: () => void;
}

const errMessage = (err: unknown, fallback: string) =>
  err instanceof Error ? err.message : fallback;

/** The list's mutations and the toast they report through. */
export function useAutomationListActions({
  onDuplicated,
}: UseAutomationListActionsArgs) {
  const queryClient = useQueryClient();
  const presendGate = usePresendGate();
  const [toast, setToast] = useState<AutomationToast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const notify = useCallback(
    (message: string, type: AutomationToast["type"]) => {
      setToast({ show: true, message, type });
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setToast(null), AUTOMATION_TOAST_MS);
    },
    []
  );

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ["automations"] });

  const deleteMutation = useMutation({
    mutationFn: async (automationId: string) => {
      await automationService.deleteAutomation(automationId);
    },
    onSuccess: async () => {
      await refresh();
      notify("Deleted automation", "success");
    },
    onError: (err) => notify(errMessage(err, "Failed to delete"), "error"),
  });

  const duplicateMutation = useMutation({
    mutationFn: (automationId: string) =>
      automationService.duplicateAutomation(automationId),
    onSuccess: async () => {
      await refresh();
      onDuplicated();
      notify("Duplicated automation", "success");
    },
    onError: (err) => notify(errMessage(err, "Failed to duplicate"), "error"),
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async (automation: Automation) => {
      const next = automation.status === "active" ? "paused" : "active";
      if (next === "paused") {
        await automationService.updateAutomationStatus(automation.id, {
          status: next,
        });
        return;
      }
      // Turning one on runs the pre-send check on the SAVED graph (what the
      // status route checks); look first so warns and blocks open the review
      // before anything is sent. The call's own 409/422 stay authoritative.
      await presendGate.run({
        action: "activate",
        preflight: () =>
          automationService.getPresendCheck(automation.id, "saved"),
        attempt: (ack) =>
          automationService.updateAutomationStatus(automation.id, {
            status: next,
            ...(ack ? { acknowledgedWarnings: ack } : {}),
          }),
      });
    },
    onSuccess: async () => {
      await refresh();
      notify("Updated status", "success");
    },
    onError: (err) => {
      // Blocked or cancelled at the pre-send review: the dialog said why.
      if (isPresendStopped(err)) return;
      notify(requestErrorMessage(err, "Failed to update status"), "error");
    },
  });

  // A created/applied automation opens in the builder; without an id, toast.
  const openCreated = (res: unknown, fallback: string) => {
    const id = automationIdFrom(res);
    if (id) {
      window.location.href = `/automations/${id}`;
      return;
    }
    notify(fallback, "success");
  };

  const applyProtocolTemplateMutation = useMutation({
    mutationFn: (template: ProtocolTemplate) =>
      automationService.createAutomation(
        buildProtocolAutomation(template, Date.now())
      ),
    onSuccess: async (res) => {
      await refresh();
      openCreated(res, "Automation created from template");
    },
    onError: (err) =>
      notify(errMessage(err, "Failed to create from template"), "error"),
  });

  const applyTemplateMutation = useMutation({
    mutationFn: async (templateId: string) => {
      await automationService.getTemplate(templateId);
      return automationService.applyTemplate(templateId);
    },
    onSuccess: (res) => openCreated(res, "Template applied"),
    onError: (err) =>
      notify(errMessage(err, "Failed to apply template"), "error"),
  });

  return {
    presendGate,
    toast,
    dismissToast: () => setToast(null),
    deleteMutation,
    duplicateMutation,
    toggleStatusMutation,
    applyProtocolTemplateMutation,
    applyTemplateMutation,
  };
}
