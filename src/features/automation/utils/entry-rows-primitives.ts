import { isDateLike } from "@/lib/date";

export const dateOrNull = (value: unknown): string | null =>
  typeof value === "string" && isDateLike(value) ? value : null;

export const countOrNull = (value: unknown): number | null =>
  typeof value === "number" && Number.isInteger(value) && value >= 0
    ? value
    : null;
