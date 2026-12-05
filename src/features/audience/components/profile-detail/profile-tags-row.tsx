"use client";

import { memo } from "react";

import { ApplyTagsPopover } from "@/audience/components/apply-tags-popover";
import {
  PlusIcon,
  XMarkIcon,
} from "@/audience/components/profile-detail/profile-detail-icons";

interface ProfileTagsRowProps {
  isLoading: boolean;
  hasId: boolean;
  tags: string[];
  availableTags: string[];
  isRemoving: boolean;
  isApplying: boolean;
  onRemoveTag: (tag: string) => void;
  onApplyTags: (tags: string[]) => Promise<void>;
}

export const ProfileTagsRow = memo(function ProfileTagsRow({
  isLoading,
  hasId,
  tags,
  availableTags,
  isRemoving,
  isApplying,
  onRemoveTag,
  onApplyTags,
}: ProfileTagsRowProps) {
  return (
    <div className="mb-10 flex flex-wrap items-center gap-2">
      {isLoading ? (
        <>
          <div className="h-7 w-20 rounded-full skeleton-wave" />
          <div className="h-7 w-28 rounded-full skeleton-wave" />
          <div className="h-7 w-24 rounded-full skeleton-wave" />
        </>
      ) : (
        <>
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card py-1.5 pl-3 pr-1.5 text-xs font-medium text-muted-foreground shadow-sm"
            >
              {tag}
              <button
                type="button"
                onClick={() => onRemoveTag(tag)}
                disabled={isRemoving}
                aria-label={`Remove tag ${tag}`}
                className="rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
              >
                <XMarkIcon className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}
          {tags.length === 0 && (
            <span className="text-sm text-muted-foreground">No tags</span>
          )}
          {hasId && (
            <ApplyTagsPopover
              availableTags={availableTags}
              activeTags={tags}
              isApplying={isApplying}
              align="start"
              onApply={onApplyTags}
              trigger={
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded-full border border-dashed border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                >
                  <PlusIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  Add tag
                </button>
              }
            />
          )}
        </>
      )}
    </div>
  );
});
