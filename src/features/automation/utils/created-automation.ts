import { isJsonObject } from "@/lib/utils";

/** The new automation's id from a create response; undefined when absent or blank. */
export function readCreatedAutomationId(res: unknown): string | undefined {
  const id = isJsonObject(res) ? res.automationId : undefined;
  return typeof id === "string" && id ? id : undefined;
}
