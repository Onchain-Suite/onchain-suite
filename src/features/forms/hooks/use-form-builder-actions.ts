"use client";

import { useState } from "react";
import { toast } from "sonner";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import type { CaptureForm } from "../forms.service";
import { buildFormInput } from "../utils/form-builder-fields";
import type { FormBuilderDraft } from "./use-form-builder-draft";
import { useUpdateForm } from "./use-forms";

/** Save, rename-persist and publish/pause for the staged draft. */
export function useFormBuilderActions(
  id: string,
  form: CaptureForm | undefined,
  draft: FormBuilderDraft
) {
  const saveMutation = useUpdateForm(undefined, { successToast: "Saved" });
  const statusMutation = useUpdateForm(undefined, { successToast: null });
  // Guard shown before a form goes live and starts collecting contacts.
  const [showPublishConfirm, setShowPublishConfirm] = useState(false);

  const buildInput = () =>
    buildFormInput({
      name: draft.name,
      tag: draft.tag,
      status: draft.status,
      origins: draft.origins,
      listId: draft.listId,
      fields: draft.fields,
      display: draft.display,
      meta: draft.meta,
      totalSteps: draft.totalSteps,
      baseSettings: form?.settings,
    });

  const save = useStableCallback(() => {
    if (!draft.name.trim()) {
      toast.error("Name is required");
      return;
    }
    saveMutation.mutate({ id, input: buildInput() });
  });

  // Persist the form name the moment the user finishes renaming (blur/Enter),
  // like the campaign editor - so the title sticks without waiting for Save,
  // whatever the form's status (draft, live, paused).
  const persistName = useStableCallback(() => {
    const next = draft.name.trim() || "Untitled form";
    if (!form || next === form.name) return;
    statusMutation.mutate({ id, input: { name: next } });
  });

  const setLive = useStableCallback((next: "active" | "paused") => {
    draft.setStatus(next);
    statusMutation.mutate(
      { id, input: { ...buildInput(), status: next } },
      {
        onSuccess: () => {
          toast.success(next === "active" ? "Form is live" : "Form paused");
          setShowPublishConfirm(false);
        },
        onError: () => setShowPublishConfirm(false),
      }
    );
  });

  const toggleLive = useStableCallback(() => {
    // Pausing is safe and instant; publishing (going live) asks first.
    if (draft.status === "active") {
      setLive("paused");
      return;
    }
    setShowPublishConfirm(true);
  });

  return {
    isSaving: saveMutation.isPending,
    isStatusPending: statusMutation.isPending,
    showPublishConfirm,
    setShowPublishConfirm,
    save,
    persistName,
    setLive,
    toggleLive,
  };
}
