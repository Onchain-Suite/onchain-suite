"use client";

import { useState } from "react";

import {
  INAPP_COPY_FEEDBACK_MS,
  type InAppCopyKind,
} from "@/settings/constants/inapp-settings";

export const useInAppCopy = () => {
  const [copied, setCopied] = useState<InAppCopyKind | null>(null);

  const copy = async (kind: InAppCopyKind, value: string) => {
    if (!value) return;
    await navigator.clipboard.writeText(value);
    setCopied(kind);
    setTimeout(() => setCopied(null), INAPP_COPY_FEEDBACK_MS);
  };

  return { copied, copy };
};
