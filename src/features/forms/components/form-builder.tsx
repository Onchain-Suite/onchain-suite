"use client";

import Link from "next/link";

import { SendConfirmDialog } from "@/components/common/send-confirm-dialog";
import { Button } from "@/components/ui/button";

import { useFormBuilder } from "../hooks/use-form-builder";
import { BuildConfigAside } from "./form-builder/build-config-aside";
import { BuildPreviewPane } from "./form-builder/build-preview-pane";
import { BuilderHeader } from "./form-builder/builder-header";
import { BuilderShell } from "./form-builder/builder-shell";
import { MobilePaneSwitch } from "./form-builder/mobile-pane-switch";
import { ShareTab } from "./form-builder/share-tab";
import { SubmissionsTab } from "./submissions-tab";

interface FormBuilderProps {
  id: string;
}

export function FormBuilder({ id }: FormBuilderProps) {
  const b = useFormBuilder(id);
  const { form, draft, actions } = b;

  if (b.isLoading) {
    return (
      <BuilderShell>
        <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
          Loading form…
        </div>
      </BuilderShell>
    );
  }
  if (b.isError || !form) {
    return (
      <BuilderShell>
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <p className="text-sm text-muted-foreground">
            Couldn&apos;t load this form.
          </p>
          <Button asChild variant="outline">
            <Link href="/forms">Back to forms</Link>
          </Button>
        </div>
      </BuilderShell>
    );
  }

  return (
    <BuilderShell>
      <SendConfirmDialog
        open={actions.showPublishConfirm}
        onOpenChange={actions.setShowPublishConfirm}
        title="Publish this form?"
        description="Once live, anyone with the link or embed can submit and become a contact."
        details={[
          { label: "Form", value: draft.name.trim() || "Untitled form" },
          {
            label: "Fields",
            value: `${b.publishFieldCount} ${
              b.publishFieldCount === 1 ? "field" : "fields"
            }`,
          },
          { label: "Contacts land in", value: b.publishDestination },
        ]}
        confirmLabel="Publish"
        confirmingLabel="Publishing…"
        confirming={actions.isStatusPending}
        onConfirm={() => actions.setLive("active")}
      />
      <BuilderHeader
        name={draft.name}
        savedName={form.name}
        live={b.live}
        renaming={b.renaming}
        tab={b.tab}
        isSaving={actions.isSaving}
        isStatusPending={actions.isStatusPending}
        onName={draft.setName}
        onRenaming={b.setRenaming}
        onPersistName={actions.persistName}
        onTab={b.setTab}
        onToggleLive={actions.toggleLive}
        onSave={actions.save}
      />

      {b.tab === "build" ? (
        <MobilePaneSwitch pane={b.mobilePane} onPane={b.setMobilePane} />
      ) : null}

      <div className="flex min-h-0 flex-1">
        {b.tab === "build" ? (
          <>
            <BuildConfigAside
              draft={draft}
              lists={b.options.lists}
              automations={b.options.automations}
              buildTab={b.buildTab}
              mobilePane={b.mobilePane}
              onBuildTab={b.setBuildTab}
              onTiming={b.setTiming}
            />
            <BuildPreviewPane
              draft={draft}
              publicToken={form.publicToken}
              publicUrl={b.publicUrl}
              device={b.device}
              mobilePane={b.mobilePane}
              onDevice={b.setDevice}
              onEditStyle={b.editStyle}
              onSelectField={b.selectField}
            />
          </>
        ) : b.tab === "submissions" ? (
          <div className="scrollbar-sleek min-h-0 flex-1 overflow-y-auto p-6">
            <div className="mx-auto max-w-5xl">
              <SubmissionsTab formId={id} />
            </div>
          </div>
        ) : (
          <div className="scrollbar-sleek min-h-0 flex-1 overflow-y-auto p-6">
            <div className="mx-auto max-w-2xl">
              <ShareTab
                surface={draft.meta.surface}
                publicUrl={b.publicUrl}
                embedCode={form.embedCode}
                submitUrl={form.submitUrl}
                fields={form.fields}
                allowedOrigins={form.allowedOrigins}
              />
            </div>
          </div>
        )}
      </div>
    </BuilderShell>
  );
}
