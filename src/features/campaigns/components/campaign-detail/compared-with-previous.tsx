import { memo, useMemo } from "react";

import { ComparisonRow } from "@/campaigns/components/campaign-detail/comparison-row";
import type { Campaign } from "@/campaigns/types/campaign";
import {
  channelMixKey,
  comparisonRows,
  type DetailRates,
} from "@/campaigns/utils/campaign-detail-metrics";

interface ComparedWithPreviousProps {
  current: Campaign;
  currentRates: DetailRates;
  all: Campaign[];
}

export const ComparedWithPrevious = memo(function ComparedWithPrevious({
  current,
  currentRates,
  all,
}: ComparedWithPreviousProps) {
  const mix = channelMixKey(current);
  const rows = useMemo(() => comparisonRows(current, all), [all, current]);

  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-foreground">
          Compared with previous campaigns
        </h2>
        <span className="text-xs text-muted-foreground">
          Deltas are this campaign against that row
        </span>
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="py-2 pr-4 font-medium">Campaign</th>
              <th className="px-4 py-2 font-medium">Recipients</th>
              <th className="px-4 py-2 font-medium">Open / view rate</th>
              <th className="px-4 py-2 font-medium">Click rate</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <ComparisonRow
                key={c.id}
                campaign={c}
                isCurrent={c.id === current.id}
                sameMix={channelMixKey(c) === mix}
                currentRates={currentRates}
              />
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        Deltas are only drawn against campaigns with the same channel mix.
        In-app push is viewed about twice as often as email is opened, so a
        push-heavy send outscores an email-only one whatever the message said -
        rows on a different mix are listed for context but not differenced.
      </p>
    </section>
  );
});
