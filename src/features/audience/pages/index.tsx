"use client";

import { useMemo } from "react";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import type { AudienceTab } from "../components/audience-answer-line";
import { AudienceListDetail } from "../components/audience-list-detail";
import { AudiencePageHeader } from "../components/audience-page/audience-page-header";
import { AudienceTabActions } from "../components/audience-page/audience-tab-actions";
import { ContactsPanel } from "../components/audience-page/contacts-panel";
import { DeleteAllDialog } from "../components/audience-page/delete-all-dialog";
import { DeleteListDialog } from "../components/audience-page/delete-list-dialog";
import { ExportProgressBanner } from "../components/audience-page/export-progress-banner";
import { ImportProgressBanner } from "../components/audience-page/import-progress-banner";
import { ListsPanel } from "../components/audience-page/lists-panel";
import { RenameListDialog } from "../components/audience-page/rename-list-dialog";
import { TagsSection } from "../components/audience-page/tags-section";
import { AudienceSegmentsTab } from "../components/audience-segments-tab";
import { AudienceTabBar } from "../components/audience-tab-bar";
import { ComposeEmailDialog } from "../components/compose-email-dialog";
import { ContactSlideOver } from "../components/contact-slide-over";
import { SuppressedTab } from "../components/suppressed-tab";
import { useAudienceContactsView } from "../hooks/use-audience-contacts-view";
import { useAudienceCopyFlash } from "../hooks/use-audience-copy-flash";
import { useAudiencePageContactActions } from "../hooks/use-audience-page-contact-actions";
import { useAudiencePageData } from "../hooks/use-audience-page-data";
import { useAudiencePageDeleteAll } from "../hooks/use-audience-page-delete-all";
import { useAudiencePageJobs } from "../hooks/use-audience-page-jobs";
import { useAudiencePageLists } from "../hooks/use-audience-page-lists";
import { useAudiencePageSync } from "../hooks/use-audience-page-sync";
import { useAudiencePageTabs } from "../hooks/use-audience-page-tabs";

/** The Audience screen: header, tabs (Contacts, Segments, Lists) and the dialogs they open. */
export function AudiencePages() {
  const tabs = useAudiencePageTabs();
  const view = useAudienceContactsView();
  const data = useAudiencePageData({
    page: view.page,
    pageSize: view.pageSize,
    sortDir: view.sortDir,
  });
  const copy = useAudienceCopyFlash();
  const jobs = useAudiencePageJobs(data.organizationId);
  const sync = useAudiencePageSync();
  const lists = useAudiencePageLists({
    segments: data.segments,
    flashCopied: copy.flash,
  });
  const contacts = useAudiencePageContactActions({
    rows: data.rows,
    profileById: data.profileById,
    selectedIds: view.selectedIds,
    setSelectedIds: view.setSelectedIds,
    availableTags: data.availableTags,
    flashCopied: copy.flash,
  });
  const deleteAll = useAudiencePageDeleteAll({
    total: data.total,
    onDeleted: view.clearSelection,
  });

  // Selection and transient views reset when the tab changes; picking a tab
  // also leaves the Suppressed filter.
  const { activeTab, setActiveTab, setShowSuppressed } = tabs;
  const changeTab = useStableCallback((tab: AudienceTab) => {
    if (tab !== activeTab) {
      view.clearSelection();
      lists.resetTransient();
    }
    setActiveTab(tab);
    setShowSuppressed(false);
  });

  const answer = useMemo(
    () => ({
      tab: activeTab,
      total: data.total,
      withWallet: data.withWallet,
      emailReachable: data.emailReachable,
      pushReachable: data.pushReachable,
      segments: data.dynamicSegmentCount,
      lists: data.segments.length,
      tags: data.availableTags.length,
    }),
    [
      activeTab,
      data.total,
      data.withWallet,
      data.emailReachable,
      data.pushReachable,
      data.dynamicSegmentCount,
      data.segments.length,
      data.availableTags.length,
    ]
  );
  const tabCounts = useMemo(
    () => ({
      contacts: data.total,
      segments: data.dynamicSegmentCount,
      lists: data.segments.length + data.availableTags.length,
    }),
    [
      data.total,
      data.dynamicSegmentCount,
      data.segments.length,
      data.availableTags.length,
    ]
  );

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      {jobs.importStatus ? (
        <ImportProgressBanner
          status={jobs.importStatus}
          onDismiss={jobs.dismissImport}
        />
      ) : null}
      {jobs.exportStatus ? (
        <ExportProgressBanner
          status={jobs.exportStatus}
          downloading={jobs.downloading}
          onDownload={jobs.download}
          onDismiss={jobs.dismissExport}
        />
      ) : null}
      <AudiencePageHeader
        answer={data.overviewLoading ? null : answer}
        syncing={sync.syncing}
        syncProgress={sync.progress}
        syncPending={sync.pending}
        onSync={sync.start}
        showDeleteAll={activeTab === "contacts" && data.total > 0}
        onDeleteAll={deleteAll.openDialog}
      />

      {lists.selectedList ? (
        <AudienceListDetail
          segment={lists.selectedList}
          onBack={lists.backToLists}
        />
      ) : (
        <>
          <AudienceTabBar
            value={activeTab}
            onChange={changeTab}
            counts={tabCounts}
          >
            <AudienceTabActions
              activeTab={activeTab}
              showSuppressed={tabs.showSuppressed}
              total={data.total}
              suppressed={data.suppressed}
              creatingTag={lists.creatingTag}
              creatingList={lists.creatingList}
              onShowSuppressed={tabs.setShowSuppressed}
              onNewTag={lists.startNewTag}
              onNewList={lists.startNewList}
            />
          </AudienceTabBar>

          {activeTab === "contacts" && tabs.showSuppressed ? (
            <SuppressedTab />
          ) : activeTab === "contacts" ? (
            <ContactsPanel
              loading={data.profilesLoading}
              error={data.profilesError}
              rows={data.rows}
              overview={data.overview}
              fieldColumns={data.tableFieldColumns}
              selectedIds={view.selectedIds}
              onSelectionChange={view.setSelectedIds}
              sortDir={view.sortDir}
              onCycleSort={view.cycleSort}
              copiedId={copy.copiedId}
              onOpen={contacts.openContact}
              onCopy={contacts.copyWallet}
              page={view.page}
              pageSize={view.pageSize}
              totalItems={data.totalItems}
              totalPages={data.totalPages}
              onPageChange={view.setPage}
              onPageSizeChange={view.changePageSize}
              recipientCount={contacts.emailRecipients.length}
              availableTags={data.availableTags}
              applyingTags={contacts.applyingTags}
              selectedWallets={contacts.selectedWallets}
              deleting={contacts.deleting}
              onCompose={contacts.openCompose}
              onApplyTags={contacts.applyTags}
              onEnqueued={view.clearSelection}
              onDeleteSelected={contacts.deleteSelected}
            />
          ) : activeTab === "lists" ? (
            <ListsPanel
              segments={data.segments}
              pagedSegments={lists.pagedSegments}
              page={lists.page}
              onPageChange={lists.setPage}
              creatingList={lists.creatingList}
              creating={lists.creating}
              copiedId={copy.copiedId}
              onNewList={lists.startNewList}
              onCloseNewList={lists.closeNewList}
              onCreate={lists.createList}
              onOpen={lists.openList}
              onCopyId={lists.copyListId}
              onRename={lists.openRename}
              onDelete={lists.openDelete}
            />
          ) : (
            <AudienceSegmentsTab />
          )}
          {activeTab === "lists" ? (
            <TagsSection
              tags={data.availableTags}
              creating={lists.creatingTag}
              onCancelCreate={lists.closeNewTag}
            />
          ) : null}
        </>
      )}

      <ContactSlideOver
        profile={contacts.selectedProfile}
        open={contacts.slideOpen}
        onOpenChange={contacts.setSlideOpen}
        availableTags={data.availableTags}
        applyingTags={contacts.applyingSlideTags}
        onApplyTags={contacts.applySlideTags}
        onCompose={contacts.sendTestFromSlide}
        // A rule list picks its own members; offering it here would only
        // end in SEGMENT_IS_RULE_BASED.
        segments={data.handPickedSegments}
        addingToSegment={contacts.addingToSegment}
        onAddToSegment={contacts.addToSegment}
      />

      <ComposeEmailDialog
        open={contacts.composeOpen}
        onOpenChange={contacts.setComposeOpen}
        recipients={contacts.emailRecipients}
        skippedCount={view.selectedIds.length - contacts.emailRecipients.length}
        onSent={view.clearSelection}
      />

      <DeleteAllDialog
        open={deleteAll.open}
        onOpenChange={deleteAll.onOpenChange}
        total={data.total}
        pending={deleteAll.pending}
        onConfirm={deleteAll.confirm}
      />
      <RenameListDialog
        target={lists.renameTarget}
        pending={lists.renaming}
        onRename={lists.renameList}
        onClose={lists.closeRename}
      />
      <DeleteListDialog
        target={lists.deleteTarget}
        pending={lists.deleting}
        onDelete={lists.deleteList}
        onClose={lists.closeDelete}
      />
    </div>
  );
}
