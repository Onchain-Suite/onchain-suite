"use client";

import { useMemo } from "react";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import type {
  OpenPreviewParams,
  TemplateRow,
  TemplateRowActions,
} from "@/campaigns/types/template-selector";

interface TemplateTarget {
  id: string;
  title: string;
}

interface UseTemplateSelectorRowActionsParams {
  selectTemplate: (row: TemplateRow) => void;
  useTemplate: (row: TemplateRow) => void;
  duplicateTemplate: (row: TemplateRow) => void;
  ensureHtmlCached: (row: TemplateRow) => void;
  openPreview: (target: OpenPreviewParams) => void;
  openRename: (target: TemplateTarget) => void;
  openDelete: (target: TemplateTarget) => void;
  onEditTemplate?: (templateId: string, templateName: string) => void;
}

/** One stable handler bundle shared by every row and card in the list. */
export function useTemplateSelectorRowActions(
  p: UseTemplateSelectorRowActionsParams
): TemplateRowActions {
  const onPreview = useStableCallback((row: TemplateRow) =>
    p.openPreview({ id: row.id, title: row.title })
  );
  const onEdit = useStableCallback((row: TemplateRow) =>
    p.onEditTemplate?.(row.id, row.title)
  );
  const onRename = useStableCallback((row: TemplateRow) =>
    p.openRename({ id: row.id, title: row.title })
  );
  const onDelete = useStableCallback((row: TemplateRow) =>
    p.openDelete({ id: row.id, title: row.title })
  );
  const { selectTemplate, useTemplate, duplicateTemplate, ensureHtmlCached } =
    p;

  return useMemo(
    () => ({
      onSelect: selectTemplate,
      onHover: ensureHtmlCached,
      onPreview,
      onUse: useTemplate,
      onEdit,
      onDuplicate: duplicateTemplate,
      onRename,
      onDelete,
    }),
    [
      selectTemplate,
      ensureHtmlCached,
      onPreview,
      useTemplate,
      onEdit,
      duplicateTemplate,
      onRename,
      onDelete,
    ]
  );
}
