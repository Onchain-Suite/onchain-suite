"use client";

import { useCallback, useMemo, useState } from "react";

import type { TemplateRow } from "@/campaigns/types/template-selector";
import {
  pageSlice,
  totalPages,
} from "@/campaigns/utils/template-selector-rows";

interface PageState {
  page: number;
  resetKey: string;
}

/**
 * Pages the saved-templates grid. The page resets whenever `resetKey` changes
 * (search/sort/tab) and is clamped when the list shrinks (e.g. after a delete).
 */
export function useTemplateSelectorPagination(
  templates: readonly TemplateRow[],
  resetKey: string
) {
  const [state, setState] = useState<PageState>({ page: 1, resetKey });
  if (state.resetKey !== resetKey) setState({ page: 1, resetKey });

  const pageCount = totalPages(templates.length);
  const page = Math.min(state.page, pageCount);

  const pagedTemplates = useMemo(
    () => pageSlice(templates, page),
    [templates, page]
  );

  const goPrevious = useCallback(
    () => setState((s) => ({ ...s, page: Math.max(1, page - 1) })),
    [page]
  );
  const goNext = useCallback(
    () => setState((s) => ({ ...s, page: Math.min(pageCount, page + 1) })),
    [page, pageCount]
  );

  return { page, pageCount, pagedTemplates, goPrevious, goNext };
}
