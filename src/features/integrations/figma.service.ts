"use client";

import { integration, request } from "./connections.service";
import type { FigmaFrameList, FigmaImportBody } from "./contracts";
import {
  type ImportedImage,
  toFigmaFrameList,
  toImportedImage,
} from "./utils/content-import";

export type * from "./contracts/figma";

const READ_TIMEOUT_MS = 30_000;
/** Figma renders the frame before answering. */
const IMPORT_TIMEOUT_MS = 90_000;

/** Figma frames for the email editor (docs/backend.md, 2026-12-12). */
export const figmaService = {
  async frames(
    fileUrl: string,
    signal?: AbortSignal,
    orgId?: string
  ): Promise<FigmaFrameList> {
    const data = await request(
      {
        method: "GET",
        url: integration("figma/frames"),
        params: { fileUrl },
        signal,
        timeout: READ_TIMEOUT_MS,
      },
      orgId
    );
    return toFigmaFrameList(data);
  },

  async import(
    body: FigmaImportBody,
    signal?: AbortSignal,
    orgId?: string
  ): Promise<ImportedImage> {
    const data = await request(
      {
        method: "POST",
        url: integration("figma/import"),
        data: body,
        signal,
        timeout: IMPORT_TIMEOUT_MS,
      },
      orgId
    );
    return toImportedImage(data);
  },
};
