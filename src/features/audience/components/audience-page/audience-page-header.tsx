import { memo } from "react";

import { PageHeader } from "@/components/page/page-header";

import { AudiencePageActions } from "./audience-page-actions";
import {
  AudienceAnswerLine,
  type AudienceAnswerLineProps,
} from "@/audience/components/audience-answer-line";

interface AudiencePageHeaderProps {
  /** The one-sentence answer; null while the overview is loading. */
  answer: AudienceAnswerLineProps | null;
  syncing: boolean;
  syncProgress: number;
  syncPending: boolean;
  onSync: () => void;
  showDeleteAll: boolean;
  onDeleteAll: () => void;
}

/** Title + answer line on the left, the action row on the right. */
export const AudiencePageHeader = memo(function AudiencePageHeader({
  answer,
  syncing,
  syncProgress,
  syncPending,
  onSync,
  showDeleteAll,
  onDeleteAll,
}: AudiencePageHeaderProps) {
  return (
    <div className="flex flex-wrap items-start gap-5">
      <PageHeader
        className="min-w-0 flex-1 basis-80"
        title="Audience"
        description={answer ? <AudienceAnswerLine {...answer} /> : undefined}
      />
      <AudiencePageActions
        syncing={syncing}
        syncProgress={syncProgress}
        syncPending={syncPending}
        onSync={onSync}
        showDeleteAll={showDeleteAll}
        onDeleteAll={onDeleteAll}
      />
    </div>
  );
});
