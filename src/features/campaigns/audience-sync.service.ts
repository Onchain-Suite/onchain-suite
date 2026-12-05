import {
  type CampaignAudienceEstimate,
  type CampaignAudienceSelection,
  campaignsService,
  type CampaignTrackingSettings,
} from "./campaigns.service";
import { extractProfileIds } from "./utils/audience";
import { audienceService } from "@/audience";

/**
 * Change-detection cache for audience/tracking sync. The backend rate-limits
 * these endpoints hard (3 requests / 10s), so every skipped no-op request
 * matters: a full sync burst (setAudience + updateTracking + estimate) spends
 * the entire budget on its own.
 *
 * Module-level on purpose - the audience step's live autosync and the wizard's
 * "Continue" save share it, so Continue right after an autosync sends zero
 * requests instead of repeating all three.
 */
const lastSynced = new Map<string, string>();

const audienceKey = (campaignId: string) => `${campaignId}:audience`;
const trackingKey = (campaignId: string) => `${campaignId}:tracking`;

export const isRateLimitError = (error: unknown): boolean =>
  error instanceof Error && error.message.startsWith("[HTTP 429]");

/**
 * Seed the cache from hydrated form state without touching the network. The
 * wizard only enables sync after the campaign hydrates, so the initial form
 * values mirror what the backend already has - re-saving them on mount would
 * waste the whole rate-limit window before the user changes anything.
 */
export function seedAudienceSyncCache(
  campaignId: string,
  audience: CampaignAudienceSelection,
  tracking: CampaignTrackingSettings
): void {
  const aKey = audienceKey(campaignId);
  const tKey = trackingKey(campaignId);
  if (!lastSynced.has(aKey)) lastSynced.set(aKey, JSON.stringify(audience));
  if (!lastSynced.has(tKey)) lastSynced.set(tKey, JSON.stringify(tracking));
}

export interface SyncAudienceSettingsResult {
  audienceChanged: boolean;
  trackingChanged: boolean;
  /** Present only when a fresh estimate was requested and succeeded. */
  estimate: CampaignAudienceEstimate | null;
}

export interface SyncAudienceSettingsParams {
  audience: CampaignAudienceSelection;
  tracking: CampaignTrackingSettings;
  forceEstimate?: boolean;
  /** Skip the estimate entirely (e.g. the wizard's Continue save). */
  skipEstimate?: boolean;
}

/**
 * Persist audience + tracking settings, sending only the requests whose
 * payload differs from the last successful sync. A recipient estimate is
 * fetched only when the audience changed (or when `forceEstimate` asks for
 * one, e.g. the audience step's first render).
 */
export async function syncAudienceSettings(
  campaignId: string,
  options: SyncAudienceSettingsParams
): Promise<SyncAudienceSettingsResult> {
  const aKey = audienceKey(campaignId);
  const tKey = trackingKey(campaignId);
  const audiencePayload = JSON.stringify(options.audience);
  const trackingPayload = JSON.stringify(options.tracking);
  const audienceChanged = lastSynced.get(aKey) !== audiencePayload;
  const trackingChanged = lastSynced.get(tKey) !== trackingPayload;

  const writes: Promise<unknown>[] = [];
  if (audienceChanged) {
    writes.push(
      campaignsService.setAudience(campaignId, options.audience).then(() => {
        lastSynced.set(aKey, audiencePayload);
      })
    );
  }
  if (trackingChanged) {
    writes.push(
      campaignsService.updateTracking(campaignId, options.tracking).then(() => {
        lastSynced.set(tKey, trackingPayload);
      })
    );
  }
  await Promise.all(writes);

  let estimate: CampaignAudienceEstimate | null = null;
  // Re-estimate on a tracking change too, not just an audience change: toggles
  // like Smart Sending and the Inactive (sunset) filter live in `tracking` and
  // move the recipient count, so the number must refresh when they flip.
  if (
    !options.skipEstimate &&
    (audienceChanged || trackingChanged || options.forceEstimate)
  ) {
    estimate = await campaignsService
      .estimateAudience(campaignId)
      .catch(() => null);
  }

  return { audienceChanged, trackingChanged, estimate };
}

const wait = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

const throwIfAborted = (signal?: AbortSignal) => {
  if (signal?.aborted) {
    throw new DOMException("Aborted", "AbortError");
  }
};

const isRateLimitedError = (error: unknown) => {
  if (!error || typeof error !== "object") return false;
  const err = error as { cause?: unknown; message?: unknown };
  const candidate = (err.cause ?? err) as {
    response?: { status?: unknown };
    status?: unknown;
    message?: unknown;
  };
  const status =
    typeof candidate.response?.status === "number"
      ? candidate.response.status
      : typeof candidate.status === "number"
        ? candidate.status
        : null;
  if (status === 429) return true;
  const msg =
    typeof err.message === "string"
      ? err.message
      : typeof candidate.message === "string"
        ? candidate.message
        : "";
  return msg.includes("429") || msg.toLowerCase().includes("rate limit");
};

interface TagPageProgress {
  tag: string;
  page: number;
}

interface ListTagProfileIdsParams {
  signal?: AbortSignal;
  onProgress?: (value: TagPageProgress) => void;
}

const listTagProfileIds = async (
  tag: string,
  options?: ListTagProfileIdsParams
) => {
  const limit = 200;
  const ids: string[] = [];
  let page = 1;

  for (;;) {
    let payload!: unknown;
    let attempts = 0;
    for (;;) {
      throwIfAborted(options?.signal);
      try {
        payload = await audienceService.listProfiles(
          { tag, page, limit },
          undefined,
          { signal: options?.signal }
        );
        break;
      } catch (error) {
        if (!isRateLimitedError(error) || attempts >= 3) throw error;
        attempts += 1;
        await wait(2000 + Math.floor(Math.random() * 3000));
      }
    }
    options?.onProgress?.({ tag, page });
    const pageIds = extractProfileIds(payload);
    if (pageIds.length === 0) break;
    ids.push(...pageIds);
    if (pageIds.length < limit) break;
    page += 1;
  }

  return ids;
};

interface ResolveTagsProgress extends TagPageProgress {
  current: number;
  total: number;
}

export interface ResolveTagsToProfileIdsParams {
  signal?: AbortSignal;
  onProgress?: (value: ResolveTagsProgress) => void;
}

/**
 * Expand selected tag names into the tagged contacts' profile ids
 * (GET /audience/profiles?tag=). Failures per tag resolve to an empty set
 * rather than failing the whole save.
 */
export async function resolveTagsToProfileIds(
  tagNames: string[],
  options?: ResolveTagsToProfileIdsParams
): Promise<string[]> {
  if (tagNames.length === 0) return [];
  const seen = new Set<string>();
  for (let i = 0; i < tagNames.length; i += 1) {
    const tag = tagNames[i] ?? "";
    if (!tag) continue;
    try {
      const ids = await listTagProfileIds(tag, {
        signal: options?.signal,
        onProgress: ({ page }) => {
          options?.onProgress?.({
            current: i + 1,
            total: tagNames.length,
            tag,
            page,
          });
        },
      });
      for (const id of ids) seen.add(id);
    } catch (_e) {
      String(_e);
    }
  }
  return Array.from(seen);
}
