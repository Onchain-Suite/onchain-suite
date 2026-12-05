"use client";

import { useEffect, useState } from "react";

import type { AudienceTab } from "../components/audience-answer-line";

/**
 * The active tab and the Contacts "suppressed" filter. Old deep links keep
 * working: Tags folded into Lists, Suppressed into Contacts. The URL is read
 * after mount to avoid a hydration mismatch / Suspense requirement.
 */
export function useAudiencePageTabs() {
  const [activeTab, setActiveTab] = useState<AudienceTab>("contacts");
  // Suppressed is a filter on Contacts (2.7), not a tab of its own.
  const [showSuppressed, setShowSuppressed] = useState(false);

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t === "lists" || t === "tags") setActiveTab("lists");
    else if (t === "segments") setActiveTab("segments");
    else if (t === "suppressed") setShowSuppressed(true);
  }, []);

  return { activeTab, setActiveTab, showSuppressed, setShowSuppressed };
}
