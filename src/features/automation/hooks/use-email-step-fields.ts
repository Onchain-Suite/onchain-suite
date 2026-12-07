"use client";

import { useState } from "react";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import type {
  EmailSource,
  EmailStepPatch,
  EmailStepValues,
} from "@/automation/types/email-step";
import {
  emailSourceOf,
  pastedHtmlPatch,
} from "@/automation/utils/email-source";

export interface UseEmailStepFieldsParams {
  values: EmailStepValues;
  onChange: (patch: EmailStepPatch) => void;
  onOpenBuilder: () => void;
}

interface EmailDialogsState {
  pasting: boolean;
  previewing: boolean;
}

export interface EmailStepModel {
  source: EmailSource | "";
  pasting: boolean;
  previewing: boolean;
  choose: (source: EmailSource) => void;
  clearSource: () => void;
  openPaste: () => void;
  closePaste: () => void;
  openPreview: () => void;
  closePreview: () => void;
  savePasted: (html: string) => void;
}

/** The email step's source choice and its two dialogs (paste HTML, preview). */
export function useEmailStepFields({
  values,
  onChange,
  onOpenBuilder,
}: UseEmailStepFieldsParams): EmailStepModel {
  const [dialogs, setDialogs] = useState<EmailDialogsState>({
    pasting: false,
    previewing: false,
  });
  const set = (patch: Partial<EmailDialogsState>) =>
    setDialogs((d) => ({ ...d, ...patch }));

  const choose = useStableCallback((source: EmailSource) => {
    onChange({ emailSource: source });
    if (source === "write") onOpenBuilder();
    if (source === "html" && !values.body.trim()) set({ pasting: true });
  });
  const clearSource = useStableCallback(() => onChange({ emailSource: "" }));
  const savePasted = useStableCallback((html: string) => {
    onChange(pastedHtmlPatch(html));
    set({ pasting: false });
  });
  const openPaste = useStableCallback(() => set({ pasting: true }));
  const closePaste = useStableCallback(() => set({ pasting: false }));
  const openPreview = useStableCallback(() => set({ previewing: true }));
  const closePreview = useStableCallback(() => set({ previewing: false }));

  return {
    source: emailSourceOf(values),
    pasting: dialogs.pasting,
    previewing: dialogs.previewing,
    choose,
    clearSource,
    openPaste,
    closePaste,
    openPreview,
    closePreview,
    savePasted,
  };
}
