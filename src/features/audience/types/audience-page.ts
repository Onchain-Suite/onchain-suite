import type { DeleteSegmentOptions } from "../contracts";

/** The Lifetime column's sort direction (null = the backend's default order). */
export type ContactSortDir = "asc" | "desc";

/** A tag reduced to what the page needs: its id (to drop list-backing tags) and name. */
export interface TagRef {
  id: string;
  name: string;
}

export interface DeleteSegmentVars extends DeleteSegmentOptions {
  id: string;
}

export interface SlideTagVars {
  profileId: string;
  tags: string[];
}

export interface AddToSegmentVars {
  segmentId: string;
  profileId: string;
}
