import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { useProjectSettingsWriter } from "./use-project-settings-writer";
import { useSeededDraft } from "./use-seeded-draft";
import type { ProjectSettingsFormData } from "@/settings/types/project-settings";
import { errorOrFallback } from "@/settings/utils/error-or-fallback";
import { keepUnsavedEdits } from "@/settings/utils/keep-unsaved-edits";
import {
  EMPTY_PROJECT_FORM,
  projectFormFromSettings,
  projectFormToPatch,
  type ProjectFormValues,
  type ProjectTextField,
  toggleSlug,
} from "@/settings/utils/project-form";

interface UseProjectEditorOptions {
  organizationId: string | null;
  settings: ProjectSettingsFormData | undefined;
}

export interface ProjectEditor {
  editing: boolean;
  startEditing: () => void;
  /** Leave edit mode, dropping the edits. */
  cancel: () => void;
  form: ProjectFormValues;
  setField: (field: ProjectTextField, value: string) => void;
  toggleChain: (slug: string) => void;
  save: () => void;
  isPending: boolean;
}

/**
 * The project card's editor: edit mode, a form that starts from the saved
 * settings, and the save
 * of the whole document. A refetch while editing keeps what the user typed;
 * only fields they have not touched follow the new copy.
 */
export function useProjectEditor({
  organizationId,
  settings,
}: UseProjectEditorOptions): ProjectEditor {
  const writer = useProjectSettingsWriter(organizationId, settings);
  const [editing, setEditing] = useState(false);
  const { draft, setDraft, reset } = useSeededDraft(
    settings,
    projectFormFromSettings,
    EMPTY_PROJECT_FORM,
    keepUnsavedEdits
  );

  const saveMutation = useMutation({
    mutationFn: () => writer.save(projectFormToPatch(draft)),
    onSuccess: (saved) => {
      setDraft(() => projectFormFromSettings(saved));
      writer.remember(saved);
      setEditing(false);
      toast.success("Project settings saved");
    },
    onError: (error: unknown) =>
      toast.error(errorOrFallback(error, "Failed to save settings")),
  });

  return {
    editing,
    startEditing: () => setEditing(true),
    cancel: () => {
      reset();
      setEditing(false);
    },
    form: draft,
    setField: (field, value) => setDraft((f) => ({ ...f, [field]: value })),
    toggleChain: (slug) =>
      setDraft((f) => ({
        ...f,
        primaryChains: toggleSlug(f.primaryChains, slug),
      })),
    save: () => saveMutation.mutate(),
    isPending: saveMutation.isPending,
  };
}
