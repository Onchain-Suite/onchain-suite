"use client";

import {
  Alert02Icon,
  ChartLineData01Icon,
  PencilEdit02Icon,
} from "@hugeicons/core-free-icons";
import type { ReactNode } from "react";

import { hugeicon } from "@/components/common";
import {
  Frame,
  FrameFooter,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { cn } from "@/lib/utils";

import { CARD_SPAN_CLASS } from "../constants/cards";

const ChartBarIcon = hugeicon(ChartLineData01Icon, "ChartBarIcon");
const ExclamationTriangleIcon = hugeicon(
  Alert02Icon,
  "ExclamationTriangleIcon"
);
const PencilSquareIcon = hugeicon(PencilEdit02Icon, "PencilSquareIcon");

export type CardSpan = 1 | 2 | "full";

export interface AnalyticsCardProps {
  title: string;
  meta?: ReactNode;
  span?: CardSpan;
  foot?: ReactNode;
  onEdit?: () => void;
  children: ReactNode;
}

/** One card in the bento: a title, a meta line, the chart, an optional footnote. */
export function AnalyticsCard({
  title,
  meta,
  span = 1,
  foot,
  onEdit,
  children,
}: AnalyticsCardProps) {
  return (
    <Frame
      role="region"
      aria-label={title}
      spacing="sm"
      className={cn("group/card min-w-0", CARD_SPAN_CLASS[`${span}`])}
    >
      <FrameHeader className="flex-row items-center gap-2">
        <FrameTitle>{title}</FrameTitle>
        {meta ? (
          <span className="text-muted-foreground ml-auto text-right text-xs">
            {meta}
          </span>
        ) : null}
        {onEdit ? (
          <Button
            variant="ghost"
            size="icon-sm"
            className={cn(
              "opacity-0 transition-opacity group-focus-within/card:opacity-100 group-hover/card:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100",
              !meta && "ml-auto"
            )}
            aria-label={`Edit ${title}`}
            onClick={onEdit}
          >
            <PencilSquareIcon aria-hidden="true" />
          </Button>
        ) : null}
      </FrameHeader>
      <FramePanel className="flex min-h-0 flex-1 flex-col justify-center">
        {children}
      </FramePanel>
      {foot ? (
        <FrameFooter className="text-muted-foreground text-xs">
          {foot}
        </FrameFooter>
      ) : null}
    </Frame>
  );
}

export interface CardEmptyProps {
  title?: string;
  reason: string;
  tag?: string;
  /** What to do about it, kept next to the reason. */
  children?: ReactNode;
}

/** Nothing to draw yet: why, in a sentence, and optionally what it is waiting on. */
export function CardEmpty({ title, reason, tag, children }: CardEmptyProps) {
  return (
    <div className="an-empty">
      <ChartBarIcon aria-hidden="true" />
      {title ? <b>{title}</b> : null}
      <p>{reason}</p>
      {tag ? <span className="an-empty__tag">{tag}</span> : null}
      {children}
    </div>
  );
}

export function CardError({ error }: { error: Error }) {
  return (
    <div className="an-empty">
      <ExclamationTriangleIcon aria-hidden="true" className="an-error" />
      <b>Couldn&apos;t load this</b>
      <p className="an-error">
        {error.message.replace(/^\[HTTP \d+\]\s*/, "")}
      </p>
    </div>
  );
}

export function CardLoading() {
  return <Skeleton className="h-[200px] w-full rounded-md" />;
}
