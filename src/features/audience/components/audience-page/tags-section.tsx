import { memo } from "react";

import { AudienceTagsTab } from "@/audience/components/audience-tags-tab";

interface TagsSectionProps {
  tags: string[];
  creating: boolean;
  onCancelCreate: () => void;
}

/** The Tags block under the Lists table. */
export const TagsSection = memo(function TagsSection({
  tags,
  creating,
  onCancelCreate,
}: TagsSectionProps) {
  return (
    <section aria-label="Tags" className="space-y-3 pt-2">
      <h2 className="text-sm font-semibold text-foreground">Tags</h2>
      <AudienceTagsTab
        tags={tags}
        creating={creating}
        onCancelCreate={onCancelCreate}
      />
    </section>
  );
});
