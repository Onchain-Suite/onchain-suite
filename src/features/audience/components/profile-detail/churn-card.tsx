import { memo } from "react";

import type { AudienceProfileChurn } from "@/audience/audience.service";
import { ExclamationCircleIcon } from "@/audience/components/profile-detail/profile-detail-icons";
import {
  CHURN_BADGE_CLASSES,
  CHURN_ICON_CLASSES,
  CHURN_LABELS,
  churnTone,
  formatUsd,
} from "@/audience/utils/profile-detail-format";

interface ChurnCardProps {
  isLoading: boolean;
  churn: AudienceProfileChurn | undefined;
}

export const ChurnCard = memo(function ChurnCard({
  isLoading,
  churn,
}: ChurnCardProps) {
  const tone = churnTone(churn?.risk);
  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
      <div className="flex items-center gap-2 mb-4">
        <ExclamationCircleIcon
          className={`h-5 w-5 ${CHURN_ICON_CLASSES[tone]}`}
          aria-hidden="true"
        />
        <h3 className="text-sm font-medium text-foreground">
          Churn Prediction
        </h3>
      </div>
      {isLoading ? (
        <div className="space-y-3">
          <div className="h-5 w-full rounded skeleton-wave" />
          <div className="h-5 w-2/3 rounded skeleton-wave" />
        </div>
      ) : churn ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span
              className={`rounded-full px-3 py-1 text-xs font-medium ${CHURN_BADGE_CLASSES[tone]}`}
            >
              {CHURN_LABELS[tone]}
            </span>
            <span className="text-xs text-muted-foreground">
              Score: {churn.score}/100
            </span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              Estimated LTV (12 months)
            </span>
            {/* null = the project has no fee rate or revenue events set, so
                there is nothing to measure; $0 is a real, measured answer. */}
            {typeof churn.predictedLtvUsd === "number" ? (
              <span className="font-semibold text-foreground">
                {formatUsd(churn.predictedLtvUsd)}
              </span>
            ) : (
              <span
                className="text-muted-foreground"
                title="Set a contract fee rate or revenue events in Settings to measure this contact's value to your project."
              >
                Not measured yet
              </span>
            )}
          </div>
        </div>
      ) : (
        <div className="text-sm text-muted-foreground">No churn prediction</div>
      )}
    </div>
  );
});
