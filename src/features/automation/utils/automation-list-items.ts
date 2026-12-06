import { isJsonObject } from "@/lib/utils";

import { parseAutomationStatus } from "./automation-status";
import { asNullableNumber, asNumber, asString } from "./coerce";
import { type Automation, type Draft, type Template } from "@/automation/types";

/** One wire row as an `Automation`; `null` when it has no id. */
export const toAutomation = (input: unknown): Automation | null => {
  if (!isJsonObject(input)) return null;
  const a = input as Record<string, unknown>;
  const id =
    asString(a.id) || asString(a.automationId) || asString(a.automation_id);
  if (id.length === 0) return null;
  // Only active/paused read as themselves; anything else (draft, archived, a
  // value the backend added later) lists as a draft.
  const wire = parseAutomationStatus(asString(a.status));
  const status: Automation["status"] =
    wire === "paused" ? "paused" : wire === "active" ? "active" : "draft";
  const triggerObj = isJsonObject(a.trigger)
    ? (a.trigger as Record<string, unknown>)
    : null;
  const entries = asNumber(a.entries ?? a.entryCount);
  const conversions = asNumber(a.conversions ?? a.conversionCount);

  return {
    id,
    name: asString(a.name) || "Untitled automation",
    description: asString(a.description),
    trigger: {
      type: asString(triggerObj?.type) || asString(a.triggerType) || "onchain",
      contract:
        asString(triggerObj?.contract) ||
        asString(a.triggerContract) ||
        undefined,
      event: asString(triggerObj?.event) || asString(a.triggerEvent) || "-",
    },
    status,
    entries,
    conversions,
    conversionRate:
      asNumber(a.conversionRate ?? a.conversion_rate) ||
      (entries > 0 ? Math.round((conversions / entries) * 1000) / 10 : 0),
    // Null, not 0, when the backend cannot value it or does not send it.
    revenue: asNullableNumber(a.revenue ?? a.revenueUsd ?? a.revenue_usd),
    lastTriggered:
      asString(a.lastTriggered ?? a.last_triggered ?? a.updatedAt) || "-",
    createdAt: asString(a.createdAt ?? a.created_at) || "-",
  };
};

/** A wire row as a `Draft`; `null` when it is not a draft or has no id. */
export const toDraft = (input: unknown): Draft | null => {
  const a = toAutomation(input);
  if (a?.status !== "draft") return null;
  return {
    id: a.id,
    name: a.name,
    description: a.description,
    trigger: a.trigger,
    lastEdited: a.createdAt,
  };
};

export const toTemplate = (input: unknown): Template | null => {
  if (!isJsonObject(input)) return null;
  const t = input as Record<string, unknown>;
  const id =
    asString(t.id) || asString(t.templateId) || asString(t.template_id);
  if (id.length === 0) return null;
  return {
    id,
    name: asString(t.name) || asString(t.title) || "Template",
    description: asString(t.description),
    category: asString(t.category) || "template",
    uses: asNumber(t.uses ?? t.useCount ?? t.appliedCount),
  };
};

/** Search ignores status filters server-side, so split drafts from the rest here. */
export const splitSearchHits = (
  list: unknown[],
  tab: "drafts" | "active"
): unknown[] =>
  list.filter((x) => {
    if (!isJsonObject(x)) return false;
    const isDraft = asString((x as Record<string, unknown>).status) === "draft";
    return tab === "drafts" ? isDraft : !isDraft;
  });

/** A draft row as the `Automation` the delete dialog is shaped around. */
export const draftToDeleteTarget = (draft: Draft): Automation => ({
  id: draft.id,
  name: draft.name,
  description: draft.description,
  trigger: draft.trigger,
  status: "draft",
  entries: 0,
  conversions: 0,
  conversionRate: 0,
  revenue: null,
  lastTriggered: "-",
  createdAt: draft.lastEdited,
});

/** Case-insensitive name filter; the same list back when there is no query. */
export const filterByName = <T extends { name: string }>(
  rows: T[],
  query: string
): T[] => {
  if (query.length === 0) return rows;
  const q = query.toLowerCase();
  return rows.filter((r) => r.name.toLowerCase().includes(q));
};
