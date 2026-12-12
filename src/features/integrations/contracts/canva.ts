/**
 * Canva designs for the email editor (docs/backend.md, 2026-12-12). Types
 * only. Connecting is the shared OAuth flow (`oauth/canva/authorize`).
 */

/** One design in `GET /organization/integrations/canva/designs`. */
export interface CanvaDesign {
  id: string;
  title: string;
  /** Canva-hosted and short-lived; null when Canva has none yet. */
  thumbnailUrl: string | null;
  updatedAt: string | null;
}

/** `GET /organization/integrations/canva/designs?query=&continuation=`.
 *  Send `continuation` back for the next page; null on the last one. */
export interface CanvaDesignPage {
  items: CanvaDesign[];
  continuation: string | null;
}

/** `POST /organization/integrations/canva/designs/:id/export` body. `page`
 *  is 1-based; null exports the first page. */
export interface CanvaExportBody {
  page: number | null;
}

/** The exported image, ready for an `<img>` in an email. */
export interface CanvaExport {
  url: string;
  width: number;
  height: number;
}
