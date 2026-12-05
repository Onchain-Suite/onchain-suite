"use client";

import { cn } from "@/lib/utils";

import { HumanEngagementStats } from "@/campaigns/components/analytics/human-engagement-stats";
import { CampaignDetailHeader } from "@/campaigns/components/campaign-detail/campaign-detail-header";
import { CampaignDetailStats } from "@/campaigns/components/campaign-detail/campaign-detail-stats";
import { ComparedWithPrevious } from "@/campaigns/components/campaign-detail/compared-with-previous";
import { DetailError } from "@/campaigns/components/campaign-detail/detail-error";
import { DetailSkeleton } from "@/campaigns/components/campaign-detail/detail-skeleton";
import { LiftRow } from "@/campaigns/components/campaign-detail/lift-row";
import { RecentActivity } from "@/campaigns/components/campaign-detail/recent-activity";
import { SHOW_RECENT_ACTIVITY } from "@/campaigns/constants/campaign-detail";
import { useCampaignDetailActions } from "@/campaigns/hooks/use-campaign-detail-actions";
import { useCampaignDetailData } from "@/campaigns/hooks/use-campaign-detail-data";
import { useCampaignDetailMetrics } from "@/campaigns/hooks/use-campaign-detail-metrics";
import { ChannelReportSection } from "@/campaigns/report/channel-report-section";
import { hasHumanStats } from "@/campaigns/utils/human-engagement";

interface CampaignDetailPageProps {
  id: string;
}

export function CampaignDetailPage({ id }: CampaignDetailPageProps) {
  const data = useCampaignDetailData(id);
  const { campaign, status, isSent, analytics, analyticsQuery, human } = data;
  const { rates, openDelta, clickDelta, channels } = useCampaignDetailMetrics({
    campaign,
    allCampaigns: data.allCampaigns,
    analytics,
  });
  const actions = useCampaignDetailActions(id, campaign);

  if (data.isLoading && !campaign) return <DetailSkeleton />;
  if (!campaign) return <DetailError />;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <CampaignDetailHeader
        campaign={campaign}
        status={status}
        isSent={isSent}
        isEditingName={actions.isEditingName}
        nameDraft={actions.nameDraft}
        isRenaming={actions.isRenaming}
        isDuplicating={actions.isDuplicating}
        onNameDraftChange={actions.setNameDraft}
        onStartRename={actions.startRename}
        onSubmitRename={actions.submitRename}
        onCancelRename={actions.cancelRename}
        onDuplicate={actions.duplicate}
        onEdit={actions.edit}
      />
      <CampaignDetailStats
        campaign={campaign}
        status={status}
        rates={rates}
        human={human}
        openDelta={openDelta}
        clickDelta={clickDelta}
      />

      {!isSent ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/40 p-10 text-center text-sm text-muted-foreground">
          This campaign hasn&apos;t sent yet - engagement analytics appear here
          once it goes out.
        </div>
      ) : (
        <>
          <LiftRow campaignId={id} />
          {hasHumanStats(human) ? (
            <section className="rounded-2xl border border-border bg-card p-5">
              <h2 className="mb-4 text-base font-semibold text-foreground">
                Email engagement
              </h2>
              <HumanEngagementStats stats={human} />
            </section>
          ) : null}
          <div
            className={cn(
              "grid gap-6",
              SHOW_RECENT_ACTIVITY && "lg:grid-cols-[1.6fr_1fr]"
            )}
          >
            <ChannelReportSection
              campaignId={id}
              analytics={analytics}
              channels={channels}
              loading={analyticsQuery.isLoading}
              error={analyticsQuery.isError}
              onRetry={() => analyticsQuery.refetch()}
            />
            {SHOW_RECENT_ACTIVITY ? (
              <RecentActivity
                events={data.activityQuery.data}
                loading={data.activityQuery.isLoading}
                error={data.activityQuery.isError}
              />
            ) : null}
          </div>

          <ComparedWithPrevious
            current={campaign}
            currentRates={rates}
            all={data.allCampaigns}
          />
        </>
      )}
    </div>
  );
}

export default CampaignDetailPage;
