"use client";

import { useCallback } from "react";

import { StatCardsSkeleton } from "@/components/page/page-skeleton";
import { Tabs } from "@/components/ui/tabs";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import { ActiveTabPanel } from "./automation-list/active-tab-panel";
import { AutomationListHeader } from "./automation-list/automation-list-header";
import { DraftsTabPanel } from "./automation-list/drafts-tab-panel";
import { TemplatesTabPanel } from "./automation-list/templates-tab-panel";
import { DeleteModal } from "./delete-modal";
import { AutomationStats } from "./stats";
import { AutomationTabs } from "./tabs";
import { Toast } from "./toast";
import type { ProtocolTemplate } from "@/automation/data/protocol-templates";
import { useAutomationListActions } from "@/automation/hooks/use-automation-list-actions";
import { useAutomationListData } from "@/automation/hooks/use-automation-list-data";
import { useAutomationListState } from "@/automation/hooks/use-automation-list-state";
import type { Automation, Draft, Template } from "@/automation/types";
import { draftToDeleteTarget } from "@/automation/utils/automation-list-items";
import { PresendDialog } from "@/presend/client";

const NO_TEMPLATES: Template[] = [];

export const AutomationList = () => {
  const view = useAutomationListState();
  const { setActiveTab, setPage, closeDelete, openDelete } = view;
  const data = useAutomationListData(view);
  const actions = useAutomationListActions({
    onDuplicated: () => setActiveTab("drafts"),
  });
  const { deleteMutation } = actions;

  const onPrev = useCallback(
    () => setPage((p) => Math.max(1, p - 1)),
    [setPage]
  );
  const onNext = useStableCallback(() =>
    setPage((p) => Math.min(data.pageCount, p + 1))
  );
  const onToggleStatus = useStableCallback((a: Automation) =>
    actions.toggleStatusMutation.mutate(a)
  );
  const onDuplicate = useStableCallback((a: Automation) =>
    actions.duplicateMutation.mutate(a.id)
  );
  const onDeleteRow = useStableCallback(openDelete);
  const onDeleteDraft = useStableCallback((d: Draft) =>
    openDelete(draftToDeleteTarget(d))
  );
  const onApplyProtocol = useStableCallback((t: ProtocolTemplate) =>
    actions.applyProtocolTemplateMutation.mutate(t)
  );
  const onApplySaved = useStableCallback((t: Template) =>
    actions.applyTemplateMutation.mutate(t.id)
  );
  const onConfirmDelete = () => {
    const target = view.deleteModal.automation;
    if (target) deleteMutation.mutate(target.id);
    closeDelete();
  };

  const protocolMutation = actions.applyProtocolTemplateMutation;
  const pagerProps = {
    page: view.page,
    pageCount: data.pageCount,
    onPrev,
    onNext,
  };

  return (
    <div className="space-y-4">
      <PresendDialog {...actions.presendGate.dialogProps} />
      <AutomationListHeader />

      {data.metricsLoading ? (
        <StatCardsSkeleton />
      ) : (
        <AutomationStats stats={data.stats} />
      )}

      <Tabs
        value={view.activeTab}
        onValueChange={setActiveTab}
        className="space-y-4"
      >
        <AutomationTabs
          activeTab={view.activeTab}
          setActiveTab={setActiveTab}
          searchQuery={view.searchQuery}
          setSearchQuery={view.setSearchQuery}
          counts={data.counts}
        />
        <ActiveTabPanel
          {...pagerProps}
          loading={data.itemsLoading}
          automations={data.filteredAutomations}
          searchQuery={view.searchQuery}
          onToggleStatus={onToggleStatus}
          onDuplicate={onDuplicate}
          onDelete={onDeleteRow}
        />
        <DraftsTabPanel
          {...pagerProps}
          drafts={data.drafts}
          onDelete={onDeleteDraft}
        />
        <TemplatesTabPanel
          templates={data.templates ?? NO_TEMPLATES}
          applyingProtocolId={
            protocolMutation.isPending
              ? (protocolMutation.variables?.id ?? null)
              : null
          }
          onApplyProtocol={onApplyProtocol}
          onApplySaved={onApplySaved}
        />
      </Tabs>

      <DeleteModal
        show={view.deleteModal.show}
        automation={view.deleteModal.automation}
        isDeleting={deleteMutation.isPending}
        onClose={closeDelete}
        onConfirm={onConfirmDelete}
      />

      <Toast
        show={!!actions.toast}
        message={actions.toast?.message ?? ""}
        type={actions.toast?.type ?? "success"}
        onClose={actions.dismissToast}
      />
    </div>
  );
};
