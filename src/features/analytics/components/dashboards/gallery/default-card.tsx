import {
  ArrowRight01Icon,
  ChartIncreaseIcon,
  HeartCheckIcon,
} from "@hugeicons/core-free-icons";
import Link from "next/link";

import { Icon } from "@/components/common";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";

import { ChartKindStrip } from "./chart-kind-strip";
import { Spark } from "./spark";
import type { BuiltInPage } from "@/analytics/constants/built-in-pages";
import { builtInKinds } from "@/analytics/utils/built-in-kinds";
import type { GalleryStat } from "@/analytics/utils/gallery";

interface DefaultCardProps {
  page: BuiltInPage;
  headline: GalleryStat[];
  trend: number[];
}

/** A built-in page: what it answers, its 30-day headline, and a way in. */
export function DefaultCard({ page, headline, trend }: DefaultCardProps) {
  return (
    <Frame
      role="article"
      aria-label={page.name}
      className="relative transition-shadow focus-within:ring-2 focus-within:ring-ring/40 hover:shadow-md"
    >
      <FramePanel className="flex flex-1 flex-col p-0">
        <div className="flex flex-1 flex-col gap-2 p-5">
          <Badge
            variant="primary-light"
            size="sm"
            radius="full"
            className="w-fit"
          >
            <Icon
              icon={
                page.id === "retention" ? HeartCheckIcon : ChartIncreaseIcon
              }
              className="size-3"
            />
            Default
          </Badge>
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            <Link
              href={`/analytics/${page.id}`}
              className="after:absolute after:inset-0 hover:underline focus-visible:outline-none"
            >
              {page.name}
            </Link>
          </h2>
          <p className="text-[13.5px] leading-relaxed text-ink-secondary">
            {page.desc}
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
          <span
            aria-hidden="true"
            className="mt-1 inline-flex w-fit items-center gap-1 text-[13px] font-medium text-link"
          >
            Open
            <Icon icon={ArrowRight01Icon} className="size-3.5" />
          </span>
          <ChartKindStrip kinds={builtInKinds(page.id)} />
        </div>
        {trend.length > 1 ? <Spark values={trend} /> : null}
      </FramePanel>
    </Frame>
  );
}
