import {
  ArrowLeft01Icon,
  Copy01Icon,
  PencilEdit02Icon,
} from "@hugeicons/core-free-icons";
import Link from "next/link";
import { memo } from "react";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

import { PRIVATE_ROUTES } from "@/config/app-routes";
import { cn } from "@/lib/utils";

import { CampaignNameEditor } from "@/campaigns/components/campaign-detail/campaign-name-editor";
import { STATUS_META, TYPE_LABEL } from "@/campaigns/constants/campaign-detail";
import { CHANNEL_DISPLAY, channelKeysFor } from "@/campaigns/data/channels";
import type { Campaign, CampaignStatus } from "@/campaigns/types/campaign";

const ArrowLeftIcon = hugeicon(ArrowLeft01Icon, "ArrowLeftIcon");
const DocumentDuplicateIcon = hugeicon(Copy01Icon, "DocumentDuplicateIcon");
const PencilSquareIcon = hugeicon(PencilEdit02Icon, "PencilSquareIcon");

interface CampaignDetailHeaderProps {
  campaign: Campaign;
  status: CampaignStatus;
  isSent: boolean;
  isEditingName: boolean;
  nameDraft: string;
  isRenaming: boolean;
  isDuplicating: boolean;
  onNameDraftChange: (value: string) => void;
  onStartRename: () => void;
  onSubmitRename: () => void;
  onCancelRename: () => void;
  onDuplicate: () => void;
  onEdit: () => void;
}

export const CampaignDetailHeader = memo(function CampaignDetailHeader({
  campaign,
  status,
  isSent,
  isEditingName,
  nameDraft,
  isRenaming,
  isDuplicating,
  onNameDraftChange,
  onStartRename,
  onSubmitRename,
  onCancelRename,
  onDuplicate,
  onEdit,
}: CampaignDetailHeaderProps) {
  const meta = STATUS_META[status] ?? STATUS_META.draft;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        <Link
          href={PRIVATE_ROUTES.CAMPAIGNS}
          className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeftIcon className="size-4" aria-hidden="true" />
          Campaigns
        </Link>
        <CampaignNameEditor
          name={campaign.name}
          isEditing={isEditingName}
          draft={nameDraft}
          disabled={isRenaming}
          onDraftChange={onNameDraftChange}
          onStart={onStartRename}
          onSubmit={onSubmitRename}
          onCancel={onCancelRename}
        />
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium",
            meta.bg,
            meta.text
          )}
        >
          <span className={cn("size-1.5 rounded-full", meta.dot)} />
          {meta.label}
        </span>
        <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
          {channelKeysFor(campaign.channelsUsed).map((key) => {
            const { Icon, label } = CHANNEL_DISPLAY[key];
            return <Icon key={key} className="size-4" aria-label={label} />;
          })}
          {TYPE_LABEL[campaign.type] ?? "Email"}
        </span>
      </div>
      <div className="flex items-center gap-2">
        {isSent ? (
          <Button
            variant="outline"
            className="rounded-xl"
            disabled={isDuplicating}
            onClick={onDuplicate}
          >
            <DocumentDuplicateIcon
              className="mr-1.5 size-4"
              aria-hidden="true"
            />
            Duplicate
          </Button>
        ) : null}
        {/* Editing stays available after send - the editor has no lock and
            autosave persists changes without re-sending (launch is a separate
            explicit action). */}
        <Button className="rounded-xl" onClick={onEdit}>
          <PencilSquareIcon className="mr-1.5 size-4" aria-hidden="true" />
          Edit campaign
        </Button>
      </div>
    </div>
  );
});
