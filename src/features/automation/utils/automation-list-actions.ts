import { isJsonObject } from "@/lib/utils";

/** The new automation's id from a create/apply response; `null` when absent or not a string. */
export const automationIdFrom = (res: unknown): string | null =>
  isJsonObject(res) && typeof res.automationId === "string" && res.automationId
    ? res.automationId
    : null;
