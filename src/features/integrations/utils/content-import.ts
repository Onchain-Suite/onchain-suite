import { isJsonObject } from "@/lib/utils";

import type {
  CanvaDesign,
  CanvaDesignPage,
  FigmaFrame,
  FigmaFrameList,
} from "../contracts";
import { ConnectionsError } from "./connection-errors";

/* Reading the Canva and Figma answers, and grouping frames for the picker.
 * Pure: no React, no network. */

const str = (v: unknown): string | null =>
  typeof v === "string" && v ? v : null;

export function toCanvaDesignPage(raw: unknown): CanvaDesignPage {
  const obj = isJsonObject(raw) ? raw : {};
  const list = Array.isArray(obj.items) ? obj.items : [];
  const items: CanvaDesign[] = list.flatMap((d) =>
    isJsonObject(d) && typeof d.id === "string"
      ? [
          {
            id: d.id,
            title: str(d.title) ?? "Untitled design",
            thumbnailUrl: str(d.thumbnailUrl),
            updatedAt: str(d.updatedAt),
          },
        ]
      : []
  );
  return { items, continuation: str(obj.continuation) };
}

export function toFigmaFrameList(raw: unknown): FigmaFrameList {
  const obj = isJsonObject(raw) ? raw : {};
  const list = Array.isArray(obj.frames) ? obj.frames : [];
  const frames: FigmaFrame[] = list.flatMap((f) =>
    isJsonObject(f) && typeof f.id === "string"
      ? [
          {
            id: f.id,
            name: str(f.name) ?? "Untitled frame",
            page: str(f.page) ?? "Page",
            thumbnailUrl: str(f.thumbnailUrl),
          },
        ]
      : []
  );
  return { fileName: str(obj.fileName) ?? "Figma file", frames };
}

export interface ImportedImage {
  url: string;
  width: number;
  height: number;
  name: string | null;
}

/** An exported image, or a BAD_RESPONSE error: never a block with no src. */
export function toImportedImage(raw: unknown): ImportedImage {
  const obj = isJsonObject(raw) ? raw : {};
  const url = str(obj.url);
  if (!url) {
    throw new ConnectionsError(
      "The export came back without an image.",
      "BAD_RESPONSE",
      200
    );
  }
  const num = (v: unknown) =>
    typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.round(v) : 0;
  return {
    url,
    width: num(obj.width),
    height: num(obj.height),
    name: str(obj.name),
  };
}

/**
 * The frame to start on: the one the pasted link points at. The server lists
 * it first (components and component sets included), so its own id wins and
 * the first frame stands in when the ids are written differently.
 */
export function linkedFrame(
  frames: readonly FigmaFrame[],
  nodeId: string | null
): FigmaFrame | null {
  if (!nodeId) return null;
  return frames.find((f) => f.id === nodeId) ?? frames[0] ?? null;
}

export interface FramePage {
  page: string;
  frames: FigmaFrame[];
}

/** Frames grouped by page, pages in the order the file has them. */
export function framesByPage(frames: readonly FigmaFrame[]): FramePage[] {
  const pages = new Map<string, FigmaFrame[]>();
  for (const f of frames) {
    const list = pages.get(f.page);
    if (list) list.push(f);
    else pages.set(f.page, [f]);
  }
  return [...pages].map(([page, list]) => ({ page, frames: list }));
}

export interface ImportFailure {
  message: string;
  /** Worth another go as is: the provider was slow or had a bad moment. */
  retryable: boolean;
}

/**
 * A failed export in plain words. Canva exports are capped at 60s server side
 * (504 `CANVA_EXPORT_TIMEOUT`) and a provider failure answers 502; both are
 * worth retrying (onchain-backend, 2026-12-12).
 */
export function importFailure(e: unknown): ImportFailure {
  if (e instanceof ConnectionsError) {
    if (e.code === "CANVA_EXPORT_TIMEOUT" || e.status === 504)
      return {
        message:
          "The export took too long. Try again, or pick a single page of a long design.",
        retryable: true,
      };
    if (e.status === 502)
      return {
        message: "The export failed on the provider's side. Try again.",
        retryable: true,
      };
  }
  return {
    message: e instanceof Error ? e.message : "The import failed.",
    retryable: false,
  };
}
