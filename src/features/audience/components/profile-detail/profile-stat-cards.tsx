import { memo } from "react";

import { formatCount, formatPercent, MISSING } from "@/utils/number-format";

import type {
  ProfileEmailStats,
  ProfileOnchainSummary,
} from "@/audience/utils/profile-detail-derive";
import { formatUsd } from "@/audience/utils/profile-detail-format";

interface StatCardProps {
  label: string;
  value: string;
  valueClassName?: string;
}

function StatCard({ label, value, valueClassName }: StatCardProps) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p
        className={`mt-2 ${valueClassName ?? ""} text-2xl font-light text-foreground sm:text-3xl`}
      >
        {value === MISSING ? (
          <>
            <span aria-hidden="true">{MISSING}</span>
            <span className="sr-only">No data</span>
          </>
        ) : (
          value
        )}
      </p>
    </div>
  );
}

interface ProfileStatCardsProps {
  emailStats: ProfileEmailStats;
  onchainSummary: ProfileOnchainSummary;
}

export const ProfileStatCards = memo(function ProfileStatCards({
  emailStats,
  onchainSummary,
}: ProfileStatCardsProps) {
  return (
    <div className="mb-10 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
      <StatCard
        label="Email Open Rate"
        value={formatPercent(emailStats.openRate)}
      />
      <StatCard
        label="Click Rate"
        value={formatPercent(emailStats.clickRate)}
      />
      <StatCard
        label="Total Txns"
        value={formatCount(onchainSummary.totalTxns)}
      />
      <StatCard
        label="Total Volume"
        valueClassName="break-words"
        value={formatUsd(onchainSummary.totalVolumeUsd)}
      />
    </div>
  );
});
