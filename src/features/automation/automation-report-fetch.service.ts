import { isJsonObject } from "@/lib/utils";

import { automationService } from "./automation.service";
import { readMessageStatsPayload } from "./utils/message-stats";
import {
  abortIfCancelled,
  asNumber,
  asString,
  pickRows,
  readTotal,
  withRateLimitRetry,
} from "./utils/report-fetch";

const AUTOMATION_PAGE_SIZE = 100;
const AUTOMATION_MAX_PAGES = 20;

const toAutomationRow = (
  input: unknown
): {
  id: string;
  name: string;
  status: string;
  captured: number;
  optInEmailsSent: number;
  completionRate: number;
} | null => {
  if (!isJsonObject(input)) return null;
  const id = asString(input.id) || asString(input.automationId);
  if (!id) return null;
  const optInEmailsSent = asNumber(input.optInEmailsSent);
  return {
    id,
    name: asString(input.name) || "Untitled automation",
    status: asString(input.status) || "draft",
    // Same policy as the Automations list (loops-table "Entered"): a pending
    // double opt-in becomes an entry on confirm, so it is counted now and the
    // two pages agree.
    captured: asNumber(input.entries ?? input.entryCount) + optInEmailsSent,
    optInEmailsSent,
    completionRate: asNumber(input.completionRate),
  };
};

/** Every automation in the org, paged sequentially (up to `MAX_PAGES`). */
export async function fetchAllAutomations(signal?: AbortSignal) {
  const items: NonNullable<ReturnType<typeof toAutomationRow>>[] = [];
  let truncated = false;

  for (let page = 1; page <= AUTOMATION_MAX_PAGES; page += 1) {
    abortIfCancelled(signal);
    const response = await withRateLimitRetry(() =>
      automationService.listAutomations({
        page,
        limit: AUTOMATION_PAGE_SIZE,
      })
    );
    const batch = pickRows(response)
      .map(toAutomationRow)
      .filter((row): row is NonNullable<typeof row> => row !== null);
    const total = readTotal(response);
    items.push(...batch);

    if (batch.length < AUTOMATION_PAGE_SIZE) break;
    if (total !== null && items.length >= total) break;
    if (page === AUTOMATION_MAX_PAGES) truncated = true;
  }

  return { items, truncated };
}

interface MessageTotals {
  delivered: number;
  opened: number;
  clicked: number;
}

interface FetchMessageTotalsResult extends MessageTotals {
  available: boolean;
}

/** Delivered/opened/clicked for one automation, summed across its nodes. */
export async function fetchMessageTotals(
  automationId: string,
  signal?: AbortSignal
): Promise<FetchMessageTotalsResult> {
  abortIfCancelled(signal);
  try {
    const response = await withRateLimitRetry(() =>
      automationService.getMessageStats(automationId, undefined, { signal })
    );
    // Bare array, `{ messages }` or `{ messages, engagementAvailable }`.
    const { messages, engagementAvailable } = readMessageStatsPayload(response);
    const totals = messages.reduce<MessageTotals>(
      (acc, message) => {
        // Untracked engagement reports zeroes that mean "unknown"; leave those
        // steps out of the totals rather than counting them as no opens.
        if (
          message.engagementAvailable === false ||
          (engagementAvailable === false &&
            message.engagementAvailable !== true)
        ) {
          return acc;
        }
        return {
          delivered: acc.delivered + asNumber(message.delivered),
          // In-app steps report `viewed`; it is the same count as `opened`.
          opened: acc.opened + asNumber(message.opened ?? message.viewed),
          clicked: acc.clicked + asNumber(message.clicked),
        };
      },
      { delivered: 0, opened: 0, clicked: 0 }
    );
    return { ...totals, available: true };
  } catch (error) {
    if ((error as { name?: string })?.name === "AbortError") throw error;
    // One automation without stats must not blank the whole report.
    return { delivered: 0, opened: 0, clicked: 0, available: false };
  }
}
