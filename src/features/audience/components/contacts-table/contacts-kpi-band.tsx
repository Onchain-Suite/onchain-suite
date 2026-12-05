import { memo, type ReactNode } from "react";

import type { AudienceOverview } from "@/features/audience/audience.service";

const whole = new Intl.NumberFormat("en-US");
const compact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});
const percent = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 0,
});

const num = (v: unknown) =>
  typeof v === "number" && Number.isFinite(v) ? v : undefined;

/** Whole numbers up to 99,999, then 120K / 1.2M, so a tile never wraps. */
const count = (v: number | undefined) =>
  v === undefined ? "-" : v < 100_000 ? whole.format(v) : compact.format(v);

const shareOf = (part: number | undefined, total: number | undefined) =>
  part !== undefined && total
    ? `${percent.format(part / total)} of contacts`
    : "";

const NOT_REPORTED = "Not reported yet";

/**
 * The audience at a glance, above the grid: the workspace-wide counts from
 * GET /audience/overview, never this page's rows, so paging and sorting leave
 * it alone. A count the backend does not report shows a dash, not a zero.
 */
export const ContactsKpiBand = memo(function ContactsKpiBand({
  overview,
}: {
  overview: AudienceOverview | undefined;
}) {
  const total = num(overview?.total);
  const withWallet = num(overview?.withWallet);
  const email = num(overview?.emailReachable);
  const push = num(overview?.pushReachable);
  const avgHealth = num(overview?.avgHealth);
  const active = num(overview?.activeCount);
  const cooling = num(overview?.coolingCount);
  const cold = num(overview?.coldCount);
  const suppressed = num(overview?.suppressed);

  const tiles: {
    key: string;
    label: string;
    value: string;
    meta: ReactNode;
  }[] = [
    {
      key: "contacts",
      label: "Contacts",
      value: count(total),
      meta:
        withWallet === undefined
          ? NOT_REPORTED
          : `${count(withWallet)} with a wallet`,
    },
    {
      key: "email",
      label: "Email reachable",
      value: count(email),
      meta: email === undefined ? NOT_REPORTED : shareOf(email, total),
    },
    {
      key: "push",
      label: "In-app push",
      value: count(push),
      meta: push === undefined ? NOT_REPORTED : shareOf(push, total),
    },
    {
      key: "health",
      label: "Average health",
      value: avgHealth === undefined ? "-" : String(Math.round(avgHealth)),
      meta: avgHealth === undefined ? NOT_REPORTED : "out of 100",
    },
    {
      key: "active",
      label: "Active",
      value: count(active),
      meta:
        cooling === undefined && cold === undefined
          ? NOT_REPORTED
          : `${count(cooling)} cooling, ${count(cold)} cold`,
    },
    {
      key: "suppressed",
      label: "Suppressed",
      value: count(suppressed),
      meta: suppressed === undefined ? NOT_REPORTED : "Left out of every send",
    },
  ];

  return (
    // Container queries break the band on the grid's own width; gap-px over
    // the border colour draws the dividers in every wrap.
    <div className="@container/kpis border-b border-border">
      <dl className="grid grid-cols-2 gap-px bg-border @xl/kpis:grid-cols-3 @5xl/kpis:grid-cols-6">
        {tiles.map((tile) => (
          <div
            key={tile.key}
            className="flex min-w-0 flex-col gap-1 bg-card px-(--frame-panel-header-px) py-3"
          >
            <dt className="text-xs text-muted-foreground">{tile.label}</dt>
            <dd className="text-xl font-semibold tracking-tight text-foreground tabular-nums">
              {tile.value}
            </dd>
            <dd className="flex min-w-0 items-center truncate text-xs text-muted-foreground tabular-nums">
              {tile.meta === "" ? "\u00a0" : tile.meta}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
});
