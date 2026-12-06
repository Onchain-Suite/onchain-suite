"use client";

import Link from "next/link";

import { ActivityTab } from "@/audience/components/profile-detail/activity-tab";
import { AttributesTab } from "@/audience/components/profile-detail/attributes-tab";
import { ChurnCard } from "@/audience/components/profile-detail/churn-card";
import { ContractActivityCard } from "@/audience/components/profile-detail/contract-activity-card";
import { EmailsTab } from "@/audience/components/profile-detail/emails-tab";
import { IntelligenceSegmentsCard } from "@/audience/components/profile-detail/intelligence-segments-card";
import { ProfileDetailHeader } from "@/audience/components/profile-detail/profile-detail-header";
import { ArrowLeftIcon } from "@/audience/components/profile-detail/profile-detail-icons";
import { ProfileStatCards } from "@/audience/components/profile-detail/profile-stat-cards";
import { ProfileTabsBar } from "@/audience/components/profile-detail/profile-tabs-bar";
import { ProfileTagsRow } from "@/audience/components/profile-detail/profile-tags-row";
import { TransactionsTab } from "@/audience/components/profile-detail/transactions-tab";
import { NO_TAGS } from "@/audience/constants/profile-detail";
import { useProfileDetailData } from "@/audience/hooks/use-profile-detail-data";
import { useProfileDetailTags } from "@/audience/hooks/use-profile-detail-tags";

export function ProfileDetailPage() {
  const data = useProfileDetailData();
  const { id, queries, profile, activeTab } = data;
  const availableTags = queries.availableTags.data ?? NO_TAGS;
  const tagActions = useProfileDetailTags(id, availableTags);
  const { isLoading } = queries;

  return (
    <div
      className="mx-auto w-full max-w-[1600px] space-y-6"
      aria-busy={isLoading}
    >
      <Link
        href="/audience"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
        Back to Audience
      </Link>

      <ProfileDetailHeader
        isLoading={isLoading}
        avatarSeed={profile?.id ?? id}
        recipientId={profile?.id ?? id}
        name={data.name}
        status={data.status}
        email={data.email}
        chain={data.chain}
        hasEmailChannel={data.hasEmailChannel}
        wallet={data.wallet}
        walletFull={data.walletFull}
      />

      <ProfileTagsRow
        isLoading={isLoading}
        hasId={data.hasId}
        tags={data.tags}
        availableTags={availableTags}
        isRemoving={tagActions.isRemoving}
        isApplying={tagActions.isApplying}
        onRemoveTag={tagActions.onRemoveTag}
        onApplyTags={tagActions.onApplyTags}
      />

      <div className="mb-10 grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
        {data.intelligenceSegments.length > 0 && (
          <IntelligenceSegmentsCard segments={data.intelligenceSegments} />
        )}
        <ContractActivityCard
          isLoading={queries.contractActivity.isLoading}
          data={queries.contractActivity.data}
        />
        <ChurnCard isLoading={isLoading} churn={queries.churn.data} />
      </div>

      <ProfileStatCards
        emailStats={data.emailStats}
        onchainSummary={data.onchainSummary}
      />

      <ProfileTabsBar activeTab={activeTab} onChange={data.setActiveTab} />

      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
        {activeTab === "activity" && (
          <ActivityTab
            isLoading={queries.activity.isLoading}
            items={queries.activity.data?.items}
          />
        )}
        {activeTab === "attributes" && (
          <AttributesTab
            isLoading={queries.profile.isLoading}
            attributes={data.profileAttributes}
          />
        )}
        {activeTab === "emails" && (
          <EmailsTab
            isLoading={queries.emails.isLoading}
            items={queries.emails.data?.items}
          />
        )}
        {activeTab === "transactions" && (
          <TransactionsTab
            isLoading={queries.transactions.isLoading}
            items={queries.transactions.data?.items}
            walletFull={data.walletFull}
          />
        )}
      </div>
    </div>
  );
}
