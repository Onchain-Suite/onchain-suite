import {
  ArrowRight01Icon,
  ChartIncreaseIcon,
  HeartCheckIcon,
} from "@hugeicons/core-free-icons";
import Link from "next/link";

import { Icon } from "@/components/common";

import { Spark } from "./spark";
import type { DefaultDashboard, GalleryStat } from "@/analytics/utils/gallery";

interface DefaultCardProps {
  dashboard: DefaultDashboard;
  headline: GalleryStat[];
  trend: number[];
}

export function DefaultCard({ dashboard, headline, trend }: DefaultCardProps) {
  const [first] = dashboard.tabs;
  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-line-subtle bg-card shadow-(--elevation-xs)">
      <div className="flex flex-1 flex-col gap-2 p-5">
        <span className="inline-flex w-fit items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-link">
          <Icon
            icon={
              dashboard.id === "growth" ? ChartIncreaseIcon : HeartCheckIcon
            }
            className="size-3"
          />
          Default
        </span>
        <h2 className="text-lg font-semibold tracking-tight text-foreground">
          {first ? (
            <Link href={`/analytics/${first.id}`} className="hover:underline">
              {dashboard.name}
            </Link>
          ) : (
            dashboard.name
          )}
        </h2>
        <p className="text-[13.5px] leading-relaxed text-ink-secondary">
          {dashboard.desc}
        </p>
        {headline.length > 0 ? (
          <p className="text-[13px] text-ink-secondary">
            {headline.map((h, i) => (
              <span key={h.label}>
                {i > 0 ? " · " : null}
                <b className="font-semibold text-foreground tabular-nums">
                  {h.value}
                </b>{" "}
                {h.label}
              </span>
            ))}
            <span className="text-ink-tertiary"> · last 30 days</span>
          </p>
        ) : null}
        {dashboard.tabs.length > 1 ? (
          <nav
            aria-label={`${dashboard.name} tabs`}
            className="mt-1 flex flex-wrap gap-1.5"
          >
            {dashboard.tabs.map((t) => (
              <Link
                key={t.id}
                href={`/analytics/${t.id}`}
                className="inline-flex items-center gap-1 rounded-md border border-line-subtle px-2 py-1 text-xs font-medium text-ink-secondary transition-colors hover:border-primary/40 hover:text-link"
              >
                {t.label}
                <Icon icon={ArrowRight01Icon} className="size-3" />
              </Link>
            ))}
          </nav>
        ) : first ? (
          <Link
            href={`/analytics/${first.id}`}
            className="mt-1 inline-flex w-fit items-center gap-1 text-[13px] font-medium text-link hover:underline"
          >
            Open
            <Icon icon={ArrowRight01Icon} className="size-3.5" />
          </Link>
        ) : null}
      </div>
      {trend.length > 1 ? <Spark values={trend} /> : null}
    </article>
  );
}
