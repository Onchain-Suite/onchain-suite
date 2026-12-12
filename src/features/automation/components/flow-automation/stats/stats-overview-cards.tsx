"use client";

import { motion } from "motion/react";

import { formatRelativeTime } from "@/lib/date";

import { NoValue } from "@/automation/components/no-value";
import type { AutomationStatsOverview } from "@/automation/contracts";
import {
  completionDetails,
  medianTimeToGoalText,
} from "@/automation/utils/stats-overview";

const CARD_MOTION = {
  initial: { opacity: 0, y: 20 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: "easeOut" as const },
  },
};

interface Card {
  label: string;
  /** Null renders the unknown placeholder, never 0. */
  value: string | null;
  details?: string[];
}

const percentText = (rate: number | null | undefined): string | null =>
  rate === null || rate === undefined ? null : `${rate}%`;

const OF_EVERYONE = "of everyone who entered";

export interface StatsOverviewCardsProps {
  overview: AutomationStatsOverview;
  hasGoal: boolean;
  /** A short name for the goal, e.g. "passport completed". */
  goalLabel?: string | null;
  lastTriggered?: string | null;
}

/**
 * The Stats tab's headline numbers: label over a big number, no icon badge
 * or delta chip. "Goal reached" sits next to "Completed" only when the
 * journey has a goal; without one it would be a 0% that measures nothing.
 * Both rates are over everyone who entered, so they read side by side
 * ("88.7% completed, 41.2% set up a passport"); they do not nest or sum.
 */
export function StatsOverviewCards({
  overview,
  hasGoal,
  goalLabel,
  lastTriggered,
}: StatsOverviewCardsProps) {
  const cards: Card[] = [
    {
      // GET /automations/:id/stats counts this flow's enrolments with no date
      // filter, so the card is all-time. Only the workspace view
      // (/automations/metrics) is a 30-day window.
      label: "Entries · all time",
      value: overview.entries?.toLocaleString() ?? null,
    },
    {
      label: "Completed",
      value: percentText(overview.completionRate),
      details: completionDetails(overview),
    },
  ];
  if (hasGoal) {
    const reached = overview.goal?.reached ?? overview.goalConversions;
    const rate = overview.goal?.conversionRate ?? overview.goalConversionRate;
    const median = medianTimeToGoalText(overview);
    cards.push({
      label: goalLabel ? `Goal: ${goalLabel}` : "Goal reached",
      value: percentText(rate),
      details: [
        `${reached.toLocaleString()} ${OF_EVERYONE}`,
        ...(median ? [`Median time to goal: ${median}`] : []),
      ],
    });
  }
  cards.push(
    { label: "Conversion rate", value: percentText(overview.conversionRate) },
    {
      label: "On-chain conversions",
      value: overview.conversions.toLocaleString(),
    },
    {
      label: "Last triggered",
      value: lastTriggered ? formatRelativeTime(lastTriggered) : "-",
    }
  );

  return (
    <div
      className={`grid grid-cols-2 gap-4 ${hasGoal ? "lg:grid-cols-6" : "lg:grid-cols-5"}`}
    >
      {cards.map((stat, i) => (
        <motion.div
          key={stat.label}
          variants={CARD_MOTION}
          initial="initial"
          animate="animate"
          transition={{ delay: i * 0.1 }}
          className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5"
        >
          <span
            className="block truncate text-sm text-muted-foreground"
            title={stat.label}
          >
            {stat.label}
          </span>
          <div className="mt-1.5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {stat.value ?? <NoValue />}
          </div>
          {stat.details?.map((line) => (
            <div key={line} className="mt-1 text-xs text-muted-foreground">
              {line}
            </div>
          ))}
        </motion.div>
      ))}
    </div>
  );
}
