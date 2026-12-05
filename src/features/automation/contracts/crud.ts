import type { TemplateStep } from "../data/protocol-templates";
import type { EmailKindCounts } from "./stats";

/**
 * The automation lifecycle. The backend's `normalizeAutomationStatus` accepts
 * exactly these four (case-insensitive, trimmed) for the list filter, the
 * status toggle and updates, and returns them lowercase. A value outside the
 * set on a READ is a wire anomaly: narrow it with `parseAutomationStatus`
 * (`utils/automation-status.ts`), never widen this union back to `string`.
 */
export type AutomationsStatus = "draft" | "active" | "paused" | "archived";

export type AutomationsListParams = {
  status?: AutomationsStatus;
  tab?: "drafts";
  search?: string;
  page?: number;
  limit?: number;
};

export type AutomationsSearchParams = {
  q?: string;
  page?: number;
  limit?: number;
};

export type AutomationsCountsResponse = {
  active: number;
  drafts: number;
  templates: number;
};

export type AutomationsMetricsResponse = {
  active: number;
  /** Enrolments in the last 30 days. */
  entries: number;
  /** Enrolments that reached the end of their flow. */
  completed: number;
  /** `completed / entries`, served by the backend. */
  completionRate: number;
  conversions: number;
  /** Attributed revenue; null when it is unknown (shown as "-", never $0). */
  revenue: number | null;
  /** Double-opt-in confirmation emails sent in the last 30 days (incl. re-sends). */
  optInEmailsSent?: number;
  /**
   * Distinct contacts enrolled in any automation in the 30-day window, by
   * email kind. Null when the backend could not count; absent on an older one.
   */
  emailKinds?: EmailKindCounts | null;
};

export type AutomationsCreateBody = {
  name: string;
  description?: string;
  triggerSpec?: unknown;
  trigger?: unknown;
  flowGraph?: unknown;
  builder?: unknown;
  steps?: unknown;
};

export type AutomationsCreateResponse = {
  automationId: string;
  status: "draft" | string;
};

/**
 * The AI "Describe it" response: a plain-language Loop turned into the SAME
 * step DSL a Protocol Play uses, so the client runs it through the identical,
 * proven `buildProtocolAutomation` graph builder (no graph-shape drift between
 * AI output and hand-authored templates). Every `steps[].triggerPreset` is
 * validated server-side against the real runtime trigger catalog.
 */
export type DescribeAutomationResponse = {
  name: string;
  description: string;
  steps: TemplateStep[];
  /** Non-fatal notes, e.g. a field left blank for the user to fill. */
  warnings?: string[];
};

export type AutomationStatusUpdateBody = {
  status: AutomationsStatus;
  /**
   * Pre-send acknowledgement: every current warn code. Only read when the
   * request turns an automation ACTIVE (or changes a live Send Email step);
   * otherwise ignored.
   */
  acknowledgedWarnings?: string[];
};
