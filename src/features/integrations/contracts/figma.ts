/**
 * Figma frames for the email editor (docs/backend.md, 2026-12-12). Types
 * only. Connecting is the shared OAuth flow (`oauth/figma/authorize`).
 */

/**
 * One top-level frame, component or component set, with the page it sits on.
 * The node a pasted link points at (`node-id`) comes first (2026-12-12).
 */
export interface FigmaFrame {
  id: string;
  name: string;
  page: string;
  thumbnailUrl: string | null;
}

/** `GET /organization/integrations/figma/frames?fileUrl=<encoded>`. */
export interface FigmaFrameList {
  fileName: string;
  frames: FigmaFrame[];
}

export type FigmaScale = 1 | 2;

/** `POST /organization/integrations/figma/import` body. */
export interface FigmaImportBody {
  fileUrl: string;
  frameId: string;
  scale: FigmaScale;
}

/** The rendered frame, ready for an `<img>` in an email. */
export interface FigmaImport {
  url: string;
  width: number;
  height: number;
  name: string;
}
