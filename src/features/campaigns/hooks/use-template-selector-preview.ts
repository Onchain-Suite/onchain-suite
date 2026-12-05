"use client";

import { useCallback, useState } from "react";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import type {
  EnsureHtmlCachedParams,
  OpenLibraryPreviewParams,
  OpenPreviewParams,
} from "@/campaigns/types/template-selector";
import { extractHtmlFromTemplate } from "@/campaigns/utils/template-selector-rows";
import {
  ONCHAIN_VARIABLE_SAMPLES,
  renderMergeTags,
  templatesService,
} from "@/templates";

interface PreviewState {
  open: boolean;
  title: string;
  html: string;
  loading: boolean;
}

const CLOSED_PREVIEW: PreviewState = {
  open: false,
  title: "",
  html: "",
  loading: false,
};

/** Preview dialog state plus the per-template HTML cache for card thumbnails. */
export function useTemplateSelectorPreview(orgId: string | null) {
  const [preview, setPreview] = useState<PreviewState>(CLOSED_PREVIEW);
  const [htmlCache, setHtmlCache] = useState<Record<string, string>>({});

  const setPreviewOpen = useCallback(
    (open: boolean) => setPreview((p) => ({ ...p, open })),
    []
  );

  const openLibraryPreview = useCallback((t: OpenLibraryPreviewParams) => {
    setPreview({
      open: true,
      title: t.title,
      html: renderMergeTags(t.html, ONCHAIN_VARIABLE_SAMPLES),
      loading: false,
    });
  }, []);

  const openPreview = useStableCallback(async (t: OpenPreviewParams) => {
    setPreview({ open: true, title: t.title, html: "", loading: true });
    let html = "";
    try {
      const full = await templatesService.get(t.id, orgId ?? undefined);
      html = extractHtmlFromTemplate(full);
      if (html.length > 0) setHtmlCache((prev) => ({ ...prev, [t.id]: html }));
    } catch {
      html = "";
    }
    setPreview((p) => ({ ...p, html, loading: false }));
  });

  const ensureHtmlCached = useStableCallback(
    async (t: EnsureHtmlCachedParams) => {
      if (htmlCache[t.id]) return;
      const fromRaw = extractHtmlFromTemplate(t.raw);
      if (fromRaw.trim().length > 0) {
        setHtmlCache((prev) => ({ ...prev, [t.id]: fromRaw }));
        return;
      }
      try {
        const full = await templatesService.get(t.id, orgId ?? undefined);
        const html = extractHtmlFromTemplate(full);
        if (html.trim().length > 0) {
          setHtmlCache((prev) => ({ ...prev, [t.id]: html }));
        }
      } catch {
        // A failed thumbnail fetch just leaves the placeholder in place.
      }
    }
  );

  return {
    preview,
    setPreviewOpen,
    htmlCache,
    openLibraryPreview,
    openPreview,
    ensureHtmlCached,
  };
}
