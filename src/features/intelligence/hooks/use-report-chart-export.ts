"use client";

import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";

import { slugify, triggerDownload } from "@/intelligence/utils/report-format";

/** Rasterize the referenced card to a PNG and download it. */
export function useReportChartExport(title: string, displayType: string) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [exporting, setExporting] = useState(false);

  const exportImage = useCallback(async () => {
    const node = cardRef.current;
    if (!node) return;
    setExporting(true);
    try {
      // Loaded on demand so the rasterizer stays out of the main bundle.
      const { toPng } = await import("html-to-image");
      const background =
        typeof window !== "undefined"
          ? window.getComputedStyle(node).backgroundColor
          : undefined;
      const dataUrl = await toPng(node, {
        pixelRatio: 2,
        backgroundColor:
          background && background !== "rgba(0, 0, 0, 0)"
            ? background
            : undefined,
      });
      triggerDownload(
        dataUrl,
        `onchainsuite-${displayType}-${slugify(title) || "chart"}.png`
      );
    } catch {
      toast.error("Failed to export chart image");
    } finally {
      setExporting(false);
    }
  }, [title, displayType]);

  return { cardRef, exporting, exportImage };
}
