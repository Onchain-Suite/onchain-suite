/** Contact count and last-updated time read off a tag object. */
export interface TagMeta {
  count: number | null;
  updatedAt?: string;
}

/** A tag picked for rename or delete: its stable id and current name. */
export interface TagTarget {
  id: string;
  name: string;
}

export interface DeleteTagVars {
  id: string;
  force?: boolean;
}

/** One visible row of the tags table, already formatted for display. */
export interface TagRowData {
  tag: string;
  countLabel: string;
  updatedLabel: string;
  /** Raw timestamp, shown as the tooltip of a formatted "updated" label. */
  updatedTitle?: string;
}
