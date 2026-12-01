"use client";

import { motion } from "framer-motion";

import { formatRelativeTime } from "@/lib/date";

import type { AutomationStatsOverview } from "@/features/automation/contracts/stats";
import { formatDurationMs } from "@/features/automation/utils/stats-overview";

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
  value: string;
  detail?: string;
}

/**
 * The Stats tab's headline numbers: label over a big number, no icon badge
 * or delta chip. "Goal reached" sits next to "Completed" only when the
 * journey has a goal; without one it would be a 0% that measures nothing.
 */
export function StatsOverviewCards({
  overview,
  hasGoal,
  lastTriggered,
}: {
  overview: AutomationStatsOverview;
  hasGoal: boolean;
  lastTriggered?: string | null;
}) {
  const cards: Card[] = [
    { label: "Entries · 30d", value: overview.entries.toLocaleString() },
    { label: "Completed", value: `${overview.completionRate}%` },
  ];
  if (hasGoal) {
    const contacts = `${overview.goalConversions.toLocaleString()} ${overview.goalConversions === 1 ? "contact" : "contacts"}`;
    const median =
      typeof overview.medianTimeToGoalMs === "number"
        ? ` · median ${formatDurationMs(overview.medianTimeToGoalMs)}`
        : "";
    cards.push({
      label: "Goal reached",
      value: `${overview.goalConversionRate}%`,
      detail: `${contacts}${median}`,
    });
  }
  cards.push(
    { label: "Conversion rate", value: `${overview.conversionRate}%` },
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
          <span className="text-sm text-muted-foreground">{stat.label}</span>
          <div className="mt-1.5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {stat.value}
          </div>
          {stat.detail ? (
            <div className="mt-1 text-xs text-muted-foreground">
              {stat.detail}
            </div>
          ) : null}
        </motion.div>
      ))}
    </div>
  );
}
