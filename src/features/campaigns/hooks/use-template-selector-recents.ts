"use client";

import { useCallback, useEffect, useState } from "react";

import { TEMPLATES_RECENTS_EVENT } from "@/campaigns/constants/template-selector";
import type { TemplateRecents } from "@/campaigns/types/template-selector";
import {
  readRecents,
  writeRecents,
} from "@/campaigns/utils/template-selector-recents";

/** Last-used timestamps per template, kept in sync across tabs and mounts. */
export function useTemplateSelectorRecents() {
  const [recents, setRecents] = useState<TemplateRecents>({});

  useEffect(() => {
    setRecents(readRecents());
    const onUpdate = () => setRecents(readRecents());
    window.addEventListener("storage", onUpdate);
    window.addEventListener(TEMPLATES_RECENTS_EVENT, onUpdate);
    return () => {
      window.removeEventListener("storage", onUpdate);
      window.removeEventListener(TEMPLATES_RECENTS_EVENT, onUpdate);
    };
  }, []);

  const markTemplateUsed = useCallback((templateId: string) => {
    const next = { ...readRecents(), [templateId]: Date.now() };
    writeRecents(next);
    setRecents(next);
  }, []);

  return { recents, markTemplateUsed };
}
