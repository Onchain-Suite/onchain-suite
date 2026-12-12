import { DATA_TRIGGER_TYPES } from "@/automation/constants/data-trigger";

/** True for a trigger type that has its own data panel. */
export const hasDataTriggerPanel = (type: string): boolean =>
  DATA_TRIGGER_TYPES.has(type);
