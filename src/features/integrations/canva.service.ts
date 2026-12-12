"use client";

import { integration, request } from "./connections.service";
import type { CanvaDesignPage } from "./contracts";
import {
  type ImportedImage,
  toCanvaDesignPage,
  toImportedImage,
} from "./utils/content-import";

export type * from "./contracts/canva";

const READ_TIMEOUT_MS = 15_000;
/** Canva renders the export before answering; a big design takes a while. */
const EXPORT_TIMEOUT_MS = 90_000;

export interface CanvaListParams {
  query?: string;
  continuation?: string | null;
}

/**
 * Canva designs for the email editor (docs/backend.md, 2026-12-12). Every
 * call takes a signal, so a new search or Cancel stops the one in flight.
 */
export const canvaService = {
  async designs(
    { query, continuation }: CanvaListParams,
    signal?: AbortSignal,
    orgId?: string
  ): Promise<CanvaDesignPage> {
    const params: Record<string, string> = {};
    if (query?.trim()) params.query = query.trim();
    if (continuation) params.continuation = continuation;
    const data = await request(
      {
        method: "GET",
        url: integration("canva/designs"),
        params,
        signal,
        timeout: READ_TIMEOUT_MS,
      },
      orgId
    );
    return toCanvaDesignPage(data);
  },

  /** Exports one page as an image. `page` is 1-based; null is the first. */
  async export(
    designId: string,
    page: number | null,
    signal?: AbortSignal,
    orgId?: string
  ): Promise<ImportedImage> {
    const data = await request(
      {
        method: "POST",
        url: integration(
          `canva/designs/${encodeURIComponent(designId)}/export`
        ),
        data: { page },
        signal,
        timeout: EXPORT_TIMEOUT_MS,
      },
      orgId
    );
    return toImportedImage(data);
  },
};
