"use client";

import { useState } from "react";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import { COPY_FLASH_MS } from "../constants/audience-page";

/** The id of the row whose "copied" check is showing, plus the trigger. */
export function useAudienceCopyFlash() {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const flash = useStableCallback((id: string) => {
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), COPY_FLASH_MS);
  });
  return { copiedId, flash };
}
