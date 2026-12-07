export interface LoopsPagingInput {
  page: number;
  perPage: number;
  /** Total across all pages; undefined when the API did not say. */
  total: number | undefined;
  /** Rows on the current page. */
  rowCount: number;
}

export interface LoopsPaging {
  hasPrev: boolean;
  hasNext: boolean;
  showingFrom: number;
  showingTo: number;
}

/** The pager's state. Without a total, a full page means there may be more. */
export function loopsPaging({
  page,
  perPage,
  total,
  rowCount,
}: LoopsPagingInput): LoopsPaging {
  const totalPages =
    total !== undefined ? Math.max(1, Math.ceil(total / perPage)) : undefined;
  return {
    hasPrev: page > 1,
    hasNext: totalPages !== undefined ? page < totalPages : rowCount >= perPage,
    showingFrom: total === 0 ? 0 : (page - 1) * perPage + 1,
    showingTo:
      total !== undefined
        ? Math.min(page * perPage, total)
        : (page - 1) * perPage + rowCount,
  };
}
