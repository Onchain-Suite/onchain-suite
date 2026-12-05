import { parseTimeOfDay, zonedWallTimeToUtcDate } from "@/lib/timezone";

import type { CampaignFormData } from "@/campaigns/validations";

const toUtc = (date: Date, time: string, timezone: string): Date => {
  const { hour, minute } = parseTimeOfDay(time);
  return zonedWallTimeToUtcDate(
    {
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      day: date.getDate(),
      hour,
      minute,
    },
    timezone
  );
};

/** The scheduled send as a UTC ISO string, or undefined when sending now (or
 *  the date/time are incomplete). `fallbackTimezone` covers a blank form zone. */
export function computeScheduleUtcIso(
  data: CampaignFormData,
  fallbackTimezone: string
): string | undefined {
  if (data.sendOption !== "schedule") return undefined;
  if (!(data.scheduleDate instanceof Date)) return undefined;
  if (typeof data.scheduleTime !== "string" || data.scheduleTime.length === 0)
    return undefined;
  const tz =
    typeof data.timezone === "string" && data.timezone.trim().length > 0
      ? data.timezone.trim()
      : fallbackTimezone;
  return toUtc(data.scheduleDate, data.scheduleTime, tz).toISOString();
}

export interface ScheduleLabelInput {
  isScheduled: boolean;
  timezone: string;
  scheduleDate?: Date;
  scheduleTime?: string;
}

/** Review-step delivery line: "Send now", "Schedule (-)" or the full date. */
export function formatScheduleLabel({
  isScheduled,
  timezone,
  scheduleDate,
  scheduleTime,
}: ScheduleLabelInput): string {
  if (!isScheduled) return "Send now";
  if (!scheduleDate || !scheduleTime) return "Schedule (-)";
  const utc = toUtc(scheduleDate, scheduleTime, timezone);
  const dt = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(utc);
  return `Schedule (${dt} ${timezone})`;
}

export interface ConfirmDeliveryInput {
  isWallet: boolean;
  isScheduled: boolean;
  timezone: string;
  scheduleDate?: Date;
  scheduleTime?: string;
}

/** Delivery line of the pre-send confirmation (no year, shorter than the
 *  review step's). */
export function formatConfirmDelivery({
  isWallet,
  isScheduled,
  timezone,
  scheduleDate,
  scheduleTime,
}: ConfirmDeliveryInput): string {
  if (isWallet || !isScheduled) return "Immediately";
  if (!scheduleDate || !scheduleTime) return "Scheduled";
  const utc = toUtc(scheduleDate, scheduleTime, timezone);
  return `${new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(utc)} ${timezone}`;
}
