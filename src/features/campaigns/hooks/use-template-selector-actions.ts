"use client";

import { useMutation } from "@tanstack/react-query";
import type { UseFormReturn } from "react-hook-form";
import { toast } from "sonner";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import { TEMPLATES_UPDATED_EVENT } from "@/campaigns/constants/template-selector";
import type {
  TabMode,
  TemplateRenamePayload,
  TemplateRow,
} from "@/campaigns/types/template-selector";
import type { CampaignFormData } from "@/campaigns/validations";
import {
  buildTemplateSeedPayload,
  type LibraryEmailTemplate,
  templatesService,
} from "@/templates";

const notifyTemplatesUpdated = () =>
  window.dispatchEvent(new Event(TEMPLATES_UPDATED_EVENT));

const errorMessage = (e: unknown, fallback: string) =>
  e instanceof Error ? e.message : fallback;

interface UseTemplateSelectorActionsParams {
  form: UseFormReturn<CampaignFormData>;
  orgId: string | null;
  refetch: () => void;
  setTab: (tab: TabMode) => void;
  markTemplateUsed: (templateId: string) => void;
  onSelectTemplate?: (templateId: string) => void;
  onUseTemplate?: (templateId: string, templateName: string) => void;
}

/** Selecting, using and mutating templates (rename, delete, duplicate). */
export function useTemplateSelectorActions({
  form,
  orgId,
  refetch,
  setTab,
  markTemplateUsed,
  onSelectTemplate,
  onUseTemplate,
}: UseTemplateSelectorActionsParams) {
  const renameMutation = useMutation({
    mutationFn: (payload: TemplateRenamePayload) =>
      templatesService.update(
        payload.id,
        { name: payload.name },
        orgId ?? undefined
      ),
    onSuccess: notifyTemplatesUpdated,
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await templatesService.remove(id, orgId ?? undefined);
      return id;
    },
    onSuccess: () => {
      toast.success("Template deleted.");
      notifyTemplatesUpdated();
      refetch();
    },
    onError: (e) => toast.error(errorMessage(e, "Failed to delete template.")),
  });

  const duplicateMutation = useMutation({
    mutationFn: (id: string) =>
      templatesService.duplicate(id, orgId ?? undefined),
    onSuccess: () => {
      toast.success("Template duplicated.");
      notifyTemplatesUpdated();
      setTab("saved");
      refetch();
    },
    onError: (e) =>
      toast.error(errorMessage(e, "Failed to duplicate template.")),
  });

  // "Use" a built-in starter template: create it in the workspace so it becomes
  // a real, sendable template, then select it for this campaign.
  const useStarterMutation = useMutation({
    mutationFn: async (tpl: LibraryEmailTemplate) => {
      const created = await templatesService.create(
        buildTemplateSeedPayload(tpl),
        orgId ?? undefined
      );
      return { created, tpl };
    },
    onSuccess: ({ created, tpl }) => {
      const id = String(created?.id ?? "");
      notifyTemplatesUpdated();
      refetch();
      if (id.length > 0) {
        markTemplateUsed(id);
        form.setValue("selectedTemplate", id);
        if (onUseTemplate) {
          onUseTemplate(id, tpl.name);
          return;
        }
        onSelectTemplate?.(id);
      }
      toast.success("Template added and applied to your campaign.");
    },
    onError: (e) => toast.error(errorMessage(e, "Couldn't use this template.")),
  });

  const selectTemplate = useStableCallback((row: TemplateRow) => {
    markTemplateUsed(row.id);
    form.setValue("selectedTemplate", row.id);
    onSelectTemplate?.(row.id);
  });

  const useTemplate = useStableCallback((row: TemplateRow) => {
    markTemplateUsed(row.id);
    if (onUseTemplate) {
      onUseTemplate(row.id, row.title);
    } else {
      selectTemplate(row);
      toast.success("Template applied to your campaign.");
    }
  });

  const duplicateTemplate = useStableCallback((row: TemplateRow) =>
    duplicateMutation.mutate(row.id)
  );

  const useStarter = useStableCallback((tpl: LibraryEmailTemplate) =>
    useStarterMutation.mutate(tpl)
  );

  const renameTemplate = useStableCallback(
    (id: string, name: string, onDone: () => void) =>
      renameMutation.mutate({ id, name }, { onSuccess: onDone })
  );

  const deleteTemplate = useStableCallback((id: string, onDone: () => void) =>
    deleteMutation.mutate(id, { onSuccess: onDone })
  );

  return {
    selectTemplate,
    useTemplate,
    duplicateTemplate,
    useStarter,
    renameTemplate,
    deleteTemplate,
    isStarterPending: useStarterMutation.isPending,
    isRenamePending: renameMutation.isPending,
    isDeletePending: deleteMutation.isPending,
  };
}
