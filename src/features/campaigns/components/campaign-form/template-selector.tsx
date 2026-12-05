"use client";

import { useCallback, useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { useWatch } from "react-hook-form";

import { getSelectedOrganizationId } from "@/lib/utils";

import { SavedTemplateList } from "./template/saved-template-list";
import { TemplateCreateDialog } from "./template/template-create-dialog";
import { TemplateDeleteDialog } from "./template/template-delete-dialog";
import { TemplateFilters } from "./template/template-filters";
import { TemplatePreviewDialog } from "./template/template-preview-dialog";
import { TemplateRenameDialog } from "./template/template-rename-dialog";
import { TemplateResultsState } from "./template/template-results";
import { TemplateToolbar } from "./template/template-toolbar";
import { useTemplateSelectorActions } from "@/campaigns/hooks/use-template-selector-actions";
import { useTemplateSelectorDialogs } from "@/campaigns/hooks/use-template-selector-dialogs";
import { useTemplateSelectorList } from "@/campaigns/hooks/use-template-selector-list";
import { useTemplateSelectorPagination } from "@/campaigns/hooks/use-template-selector-pagination";
import { useTemplateSelectorPreview } from "@/campaigns/hooks/use-template-selector-preview";
import { useTemplateSelectorRecents } from "@/campaigns/hooks/use-template-selector-recents";
import { useTemplateSelectorRowActions } from "@/campaigns/hooks/use-template-selector-row-actions";
import type {
  ChannelFilter,
  SortMode,
  TabMode,
  ViewMode,
} from "@/campaigns/types/template-selector";
import type { CampaignFormData } from "@/campaigns/validations";
import type { LibraryEmailTemplate } from "@/templates";

interface TemplateSelectorProps {
  form: UseFormReturn<CampaignFormData>;
  /** Campaign delivery channel - push campaigns default to push templates. */
  channel?: "email" | "in-app-push";
  onCreateEditor?: (opts?: { templateName?: string }) => void;
  onSelectTemplate?: (templateId: string) => void;
  onEditTemplate?: (templateId: string, templateName: string) => void;
  onUseTemplate?: (templateId: string, templateName: string) => void;
}

export function TemplateSelector({
  form,
  channel,
  onCreateEditor,
  onSelectTemplate,
  onEditTemplate,
  onUseTemplate,
}: TemplateSelectorProps) {
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [tab, setTab] = useState<TabMode>("library");
  const [sortMode, setSortMode] = useState<SortMode>("used");
  const [search, setSearch] = useState("");
  // Templates follow the campaign's channel - no manual override UI.
  const channelFilter: ChannelFilter =
    channel === "in-app-push" ? "inapp" : "email";
  const orgId = getSelectedOrganizationId();

  const selectedTemplate = useWatch({
    control: form.control,
    name: "selectedTemplate",
  });

  const { recents, markTemplateUsed } = useTemplateSelectorRecents();
  const { templates, isLoading, isError, refetch } = useTemplateSelectorList({
    orgId,
    tab,
    search,
    sortMode,
    channelFilter,
    recents,
  });
  const pagination = useTemplateSelectorPagination(
    templates,
    `${search}|${sortMode}|${tab}`
  );
  const previewState = useTemplateSelectorPreview(orgId);
  const dialogs = useTemplateSelectorDialogs();
  const actions = useTemplateSelectorActions({
    form,
    orgId,
    refetch,
    setTab,
    markTemplateUsed,
    onSelectTemplate,
    onUseTemplate,
  });

  const { openLibraryPreview } = previewState;
  const rowActions = useTemplateSelectorRowActions({
    selectTemplate: actions.selectTemplate,
    useTemplate: actions.useTemplate,
    duplicateTemplate: actions.duplicateTemplate,
    ensureHtmlCached: previewState.ensureHtmlCached,
    openPreview: previewState.openPreview,
    openRename: dialogs.openRename,
    openDelete: dialogs.openDelete,
    onEditTemplate,
  });

  const previewStarter = useCallback(
    (tpl: LibraryEmailTemplate) =>
      openLibraryPreview({ title: tpl.name, html: tpl.html }),
    [openLibraryPreview]
  );

  const handleCreate = () =>
    dialogs.openCreate(String(form.getValues("emailSubject") ?? "").trim());

  const { remove, rename, create } = dialogs;

  return (
    <div className="space-y-4">
      <TemplateToolbar tab={tab} onTabChange={setTab} onCreate={handleCreate} />
      <TemplateFilters
        search={search}
        onSearchChange={setSearch}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        sortMode={sortMode}
        onSortModeChange={setSortMode}
      />

      {isLoading || isError || templates.length === 0 ? (
        <TemplateResultsState
          isLoading={isLoading}
          isError={isError}
          isEmpty={templates.length === 0}
          hasSearch={search.trim().length > 0}
          tab={tab}
          starterPending={actions.isStarterPending}
          onRetry={refetch}
          onCreateEditor={onCreateEditor}
          onPreviewStarter={previewStarter}
          onUseStarter={actions.useStarter}
        />
      ) : (
        <SavedTemplateList
          rows={pagination.pagedTemplates}
          total={templates.length}
          page={pagination.page}
          pageCount={pagination.pageCount}
          viewMode={viewMode}
          isSaved={tab === "saved"}
          selectedId={selectedTemplate}
          htmlCache={previewState.htmlCache}
          onPreviousPage={pagination.goPrevious}
          onNextPage={pagination.goNext}
          {...rowActions}
        />
      )}

      <TemplatePreviewDialog
        open={previewState.preview.open}
        onOpenChange={previewState.setPreviewOpen}
        title={previewState.preview.title}
        html={previewState.preview.html}
        loading={previewState.preview.loading}
      />
      <TemplateDeleteDialog
        open={remove.open}
        onOpenChange={dialogs.setDeleteOpen}
        title={remove.title}
        canDelete={Boolean(remove.id)}
        pending={actions.isDeletePending}
        onConfirm={() => {
          if (remove.id)
            actions.deleteTemplate(remove.id, dialogs.finishDelete);
        }}
      />
      <TemplateCreateDialog
        open={create.open}
        onOpenChange={dialogs.setCreateOpen}
        initialName={create.initialName}
        onContinue={
          onCreateEditor
            ? (name) => {
                dialogs.setCreateOpen(false);
                onCreateEditor({ templateName: name });
              }
            : undefined
        }
      />
      <TemplateRenameDialog
        open={rename.open}
        onOpenChange={dialogs.setRenameOpen}
        initialName={rename.title}
        hasTarget={Boolean(rename.id)}
        pending={actions.isRenamePending}
        onSave={(name) => {
          if (rename.id)
            actions.renameTemplate(rename.id, name, dialogs.finishRename);
        }}
      />
    </div>
  );
}
