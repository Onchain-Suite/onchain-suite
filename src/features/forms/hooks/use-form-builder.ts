"use client";

import { useMemo, useState } from "react";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import type { FormTiming } from "../forms.service";
import type {
  BuilderTab,
  BuildTab,
  MobilePane,
  PreviewDevice,
} from "../types/form-builder";
import { publicFormUrl } from "../utils/public-url";
import { useFormBuilderActions } from "./use-form-builder-actions";
import { useFormBuilderDraft } from "./use-form-builder-draft";
import { useFormBuilderOptions } from "./use-form-builder-options";
import { useForm } from "./use-forms";

/** Everything the full-page form builder needs: server form, draft, UI state. */
export function useFormBuilder(id: string) {
  const { data: form, isLoading, isError } = useForm(id);
  const draft = useFormBuilderDraft(form);
  const actions = useFormBuilderActions(id, form, draft);
  const options = useFormBuilderOptions(draft.meta.afterSubmit.enrolAutomation);

  const [tab, setTab] = useState<BuilderTab>("build");
  const [buildTab, setBuildTab] = useState<BuildTab>("fields");
  // On narrow screens the config aside and the preview can't sit side by side,
  // so a phone shows one at a time via this toggle (both show together on lg).
  const [mobilePane, setMobilePane] = useState<MobilePane>("edit");
  const [device, setDevice] = useState<PreviewDevice>("desktop");
  const [renaming, setRenaming] = useState(false);

  const publicUrl = useMemo(
    () => (form ? publicFormUrl(form.publicToken) : ""),
    [form]
  );

  const { setSelectedKey } = draft;
  const selectField = useStableCallback((key: string) => {
    setSelectedKey(key);
    setBuildTab("fields");
  });
  const editStyle = useStableCallback(() => setBuildTab("settings"));
  const setTiming = useStableCallback((timing: FormTiming) =>
    draft.setMeta((m) => ({ ...m, timing }))
  );

  const publishDestination =
    options.lists.find((l) => l.id === draft.listId)?.name ??
    "Default audience";
  const publishFieldCount = draft.fields.filter(
    (f) => f.key.trim().length > 0
  ).length;

  return {
    form,
    isLoading,
    isError,
    draft,
    actions,
    options,
    tab,
    setTab,
    buildTab,
    setBuildTab,
    mobilePane,
    setMobilePane,
    device,
    setDevice,
    renaming,
    setRenaming,
    publicUrl,
    live: draft.status === "active",
    selectField,
    editStyle,
    setTiming,
    publishDestination,
    publishFieldCount,
  };
}
