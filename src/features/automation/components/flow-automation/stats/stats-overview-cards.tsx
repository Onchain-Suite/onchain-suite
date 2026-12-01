"use client";

import { motion } from "framer-motion";

import { formatRelativeTime } from "@/lib/date";

/** The headline numbers across the top of the Stats tab. */
export function StatsOverviewCards({
  statsEntries,
  statsOptInEmails,
  statsCompletionRate,
  statsConvRate,
  statsConversions,
  lastTriggered,
}: {
  statsEntries: number;
  statsOptInEmails: number;
  statsCompletionRate: number;
  statsConvRate: number;
  statsConversions: number;
  lastTriggered?: string | null;
}) {
  return (
    <>
      {/* Overview Cards - reference layout: label over a big number,
          no icon badge or delta chip. */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {[
          {
            label: "Entries",
            value: (statsEntries + statsOptInEmails).toLocaleString(),
          },
          {
            label: "Completed",
            value: `${statsCompletionRate}%`,
          },
          {
            label: "Conversion rate",
            value: `${statsConvRate}%`,
          },
          {
            label: "On-chain conversions",
            value: statsConversions.toLocaleString(),
          },
          {
            label: "Last triggered",
            value: lastTriggered ? formatRelativeTime(lastTriggered) : "-",
          },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            variants={{
              initial: { opacity: 0, y: 20 },
              animate: {
                opacity: 1,
                y: 0,
                transition: { duration: 0.4, ease: "easeOut" },
              },
            }}
            initial="initial"
            animate="animate"
            transition={{ delay: i * 0.1 }}
            className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5"
          >
            <span className="text-sm text-muted-foreground">{stat.label}</span>
            <div className="mt-1.5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {stat.value}
            </div>
          </motion.div>
        ))}
      </div>
    </>
  );
}
