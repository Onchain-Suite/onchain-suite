"use client";

import {
  Archive02Icon,
  ArrowLeft01Icon,
  MailSend01Icon,
} from "@hugeicons/core-free-icons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { Notice } from "../shell/notice";
import { ArchiveTemplateDialog } from "./archive-template-dialog";
import { EditorStatus } from "./editor-status";
import { ReviewChecklist } from "./review-checklist";
import { SendTestDialog } from "./send-test-dialog";
import { TemplateFields } from "./template-fields";
import { TemplatePreview } from "./template-preview";
import { TemplateVariables } from "./template-variables";
import { TemplateVersions } from "./template-versions";
import type {
  TemplateVariable,
  TemplateVersion,
} from "@/transactional/contracts";
import { toEmailFailure } from "@/transactional/emails.service";
import { useEditorExtras } from "@/transactional/hooks/use-editor-extras";
import { useTemplateDraft } from "@/transactional/hooks/use-template-draft";
import {
  useTemplate,
  useTemplateActions,
  useTemplateVersions,
} from "@/transactional/hooks/use-templates";
import { TRANSACTIONAL_ROUTES } from "@/transactional/utils/routes";
import {
  hasUnpublishedChanges,
  templateErrorCopy,
} from "@/transactional/utils/templates";

const CARD = "rounded-xl border border-line-subtle bg-card p-4 sm:p-5";

/**
 * One template: the draft on the left (saved as you type), the rendered
 * preview and version history on the right. Publish freezes the saved draft
 * as the next version; sends without a version take the newest.
 */
export function TemplateEditor({ idOrAlias }: { idOrAlias: string }) {
  const router = useRouter();
  const query = useTemplate(idOrAlias);
  const template = query.data;
  const id = template?.id ?? null;
  const versions = useTemplateVersions(id);
  const { publish, archive } = useTemplateActions();
  const { draft, update, state, revision, errors } = useTemplateDraft(template);
  const [previewVersion, setPreviewVersion] = useState<number | null>(null);
  const [archiving, setArchiving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const extras = useEditorExtras(draft);

  const latest = versions.data?.[0] ?? null;
  const unpublished = useMemo(
    () => (draft ? hasUnpublishedChanges(draft, latest) : false),
    [draft, latest]
  );

  const onVariables = useCallback(
    (variables: TemplateVariable[]) => update({ variables }),
    [update]
  );
  const onCopyToDraft = useCallback(
    (v: TemplateVersion) => {
      update({
        subject: v.subject,
        html: v.html,
        text: v.text,
        variables: v.variables,
        ...(v.preheader !== undefined ? { preheader: v.preheader } : {}),
        ...(v.layout_id !== undefined ? { layout_id: v.layout_id } : {}),
      });
      setPreviewVersion(null);
    },
    [update]
  );

  if (query.isPending) {
    return (
      <div className="grid gap-4 lg:grid-cols-2" aria-hidden="true">
        <Skeleton className="h-[520px] rounded-xl" />
        <Skeleton className="h-[520px] rounded-xl" />
      </div>
    );
  }
  if (query.isError || !template) {
    const copy = templateErrorCopy(toEmailFailure(query.error));
    return (
      <Notice
        title={copy.title}
        action={
          <Button variant="outline" size="sm" asChild>
            <Link href={TRANSACTIONAL_ROUTES.TEMPLATES}>All templates</Link>
          </Button>
        }
      >
        {copy.body}
      </Notice>
    );
  }
  if (!draft) return null;

  const canPublish =
    state.kind === "saved" && unpublished && !publish.isPending;

  return (
    <div className="flex flex-col gap-4 pb-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="ghost" size="sm" asChild>
          <Link href={TRANSACTIONAL_ROUTES.TEMPLATES}>
            <Icon icon={ArrowLeft01Icon} className="size-4" />
            Templates
          </Link>
        </Button>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-semibold tracking-[-0.2px] text-foreground">
            {draft.name || "Untitled template"}
          </h2>
          <EditorStatus
            state={state}
            latestVersion={latest?.version ?? null}
            unpublished={unpublished}
            notice={template.notice}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setTesting(true)}
            disabled={state.kind !== "saved"}
            title={
              state.kind !== "saved" ? "Wait for the draft to save" : undefined
            }
          >
            <Icon icon={MailSend01Icon} className="size-4" />
            Send a test
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setArchiving(true)}
          >
            <Icon icon={Archive02Icon} className="size-4" />
            Archive
          </Button>
          <Button
            size="sm"
            disabled={!canPublish}
            onClick={() => publish.mutate(template.id)}
            title={
              state.kind !== "saved"
                ? "Wait for the draft to save"
                : !unpublished
                  ? "The draft matches the latest version"
                  : undefined
            }
          >
            {publish.isPending
              ? "Publishing…"
              : latest
                ? `Publish v${latest.version + 1}`
                : "Publish v1"}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <section className={CARD}>
            <TemplateFields
              draft={draft}
              errors={errors}
              onChange={update}
              layouts={extras.layouts}
            />
          </section>
          <section className={CARD}>
            <TemplateVariables
              draft={draft}
              error={errors.variables}
              onChange={onVariables}
            />
          </section>
        </div>
        <div className="flex flex-col gap-4">
          <section className={CARD}>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-foreground">Preview</h3>
              <span className="text-[12px] text-ink-tertiary">
                {previewVersion === null
                  ? state.kind === "saved"
                    ? "Saved draft"
                    : "Saved draft (updates after it saves)"
                  : `Version ${previewVersion}`}
              </span>
            </div>
            <TemplatePreview
              templateId={template.id}
              revision={revision}
              version={previewVersion}
              variables={draft.variables}
              onValues={setValues}
            />
          </section>
          <section className={CARD}>
            <ReviewChecklist checks={extras.checks} />
          </section>
          <section className={CARD}>
            <TemplateVersions
              versions={versions.data ?? []}
              loading={versions.isPending}
              failed={versions.isError}
              previewing={previewVersion}
              onPreview={setPreviewVersion}
              onCopyToDraft={onCopyToDraft}
            />
          </section>
        </div>
      </div>

      <SendTestDialog
        open={testing}
        templateId={template.id}
        values={values}
        simulator={extras.simulator}
        onClose={() => setTesting(false)}
      />
      <ArchiveTemplateDialog
        open={archiving}
        name={draft.name}
        pending={archive.isPending}
        onClose={() => setArchiving(false)}
        onConfirm={() =>
          archive.mutate(template.id, {
            onSuccess: () => {
              setArchiving(false);
              router.push(TRANSACTIONAL_ROUTES.TEMPLATES);
            },
          })
        }
      />
    </div>
  );
}
