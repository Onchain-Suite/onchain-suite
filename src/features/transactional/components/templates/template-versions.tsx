"use client";

import { memo } from "react";

import { Skeleton } from "@/components/ui/skeleton";

import { formatDateTime, formatRelativeTime } from "@/lib/date";
import { cn } from "@/lib/utils";

import type { TemplateVersion } from "../../contracts/templates";
import { Button } from "@/shared/components/ui/button";

/**
 * Version history, newest first. A version is frozen: "Preview" renders it,
 * "Copy to draft" puts its content back in the editor to change and publish
 * again. Nothing here changes a published version.
 */
export const TemplateVersions = memo(function TemplateVersions({
  versions,
  loading,
  failed,
  previewing,
  onPreview,
  onCopyToDraft,
}: {
  versions: TemplateVersion[];
  loading: boolean;
  failed: boolean;
  /** The version in the preview, or null for the draft. */
  previewing: number | null;
  onPreview: (version: number | null) => void;
  onCopyToDraft: (version: TemplateVersion) => void;
}) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-(--text-primary)">
          Versions
        </h3>
        {previewing !== null ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onPreview(null)}
          >
            Back to draft
          </Button>
        ) : null}
      </div>
      {loading ? (
        <Skeleton className="h-16 w-full rounded-lg" />
      ) : failed ? (
        <p className="text-[12.5px] text-(--text-tertiary)">
          Couldn&apos;t load the versions.
        </p>
      ) : versions.length === 0 ? (
        <p className="text-[12.5px] text-(--text-tertiary)">
          Not published yet. A send by this template is refused (
          <code className="font-mono">TEMPLATE_NOT_PUBLISHED</code>) until you
          publish a version.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-(--border-subtle) rounded-lg border border-(--border-subtle)">
          {versions.map((v, i) => (
            <li
              key={v.version}
              className={cn(
                "flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-[12.5px]",
                previewing === v.version && "bg-(--bg-selected)"
              )}
            >
              <span className="font-mono font-semibold text-(--text-primary)">
                v{v.version}
              </span>
              {i === 0 ? (
                <span className="text-[11.5px] text-(--status-success-text)">
                  Latest, used by default
                </span>
              ) : null}
              <span
                className="text-(--text-tertiary)"
                title={formatDateTime(v.published_at)}
              >
                {formatRelativeTime(v.published_at)}
              </span>
              <span className="ml-auto flex gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onPreview(v.version)}
                >
                  Preview
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onCopyToDraft(v)}
                >
                  Copy to draft
                </Button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
});
