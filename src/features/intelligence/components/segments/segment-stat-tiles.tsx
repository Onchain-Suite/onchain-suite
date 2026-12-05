import {
  ChartIncreaseIcon,
  UserGroupIcon as UserGroupGlyph,
} from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

import { isJsonObject } from "@/lib/utils";
import { formatCount, MISSING } from "@/utils/number-format";

const ArrowTrendingUpIcon = hugeicon(ChartIncreaseIcon, "ArrowTrendingUpIcon");
const UserGroupIcon = hugeicon(UserGroupGlyph, "UserGroupIcon");

const asNumber = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) ? v : null;

/** `reachable: { email, push }` from the segment API, or null when absent. */
export const readReachable = (
  v: unknown
): { email: number; push: number } | null => {
  if (!isJsonObject(v)) return null;
  const email = asNumber(v.email);
  const push = asNumber(v.push);
  return email === null || push === null ? null : { email, push };
};

export interface SegmentStatTilesProps {
  size: number | null;
  reachable: { email: number; push: number } | null;
}

/** Headline tiles on the segment detail page: explicit members and reach. */
export function SegmentStatTiles({ size, reachable }: SegmentStatTilesProps) {
  return (
    <div className="grid gap-6 md:grid-cols-3">
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-muted-foreground">
            Profiles
          </h3>
          <UserGroupIcon
            className="h-4 w-4 text-muted-foreground"
            aria-hidden="true"
          />
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          {size === null ? (
            <span className="text-lg font-semibold text-muted-foreground">
              Resolved on use
            </span>
          ) : (
            <span className="text-2xl font-bold">{formatCount(size)}</span>
          )}
        </div>
      </div>
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-muted-foreground">
            Reachable now
          </h3>
          <ArrowTrendingUpIcon
            className="h-4 w-4 text-muted-foreground"
            aria-hidden="true"
          />
        </div>
        {reachable ? (
          <dl className="mt-2 space-y-1 text-sm">
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-muted-foreground">Email</dt>
              <dd className="text-lg font-semibold tabular-nums">
                {formatCount(reachable.email)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-muted-foreground">In-app push</dt>
              <dd className="text-lg font-semibold tabular-nums">
                {formatCount(reachable.push)}
              </dd>
            </div>
          </dl>
        ) : (
          <span className="mt-2 block text-lg font-semibold text-muted-foreground">
            {MISSING}
          </span>
        )}
        <p className="mt-2 text-xs text-muted-foreground">
          Members a send would reach today, per channel.
        </p>
      </div>
    </div>
  );
}
