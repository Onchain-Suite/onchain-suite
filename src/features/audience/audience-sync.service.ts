import { isNoDataError, request } from "./audience-request";
import type { AudienceSyncStatus } from "./contracts";

export const audienceSyncService = {
  /** `POST /audience/sync` (202) - enqueue a wallet sync for the org. */
  syncWallets(force?: boolean, orgId?: string) {
    return request<AudienceSyncStatus>(
      {
        method: "POST",
        url: "/audience/sync",
        data: force ? { force: true } : {},
      },
      orgId
    );
  },

  /**
   * `GET /audience/sync` with no jobId: the org's latest wallet sync, or `null`
   * when it has never synced. The backend answers that case with 404 today (200
   * with `data: null` once its change ships); both mean "never synced". Any
   * other failure is thrown, so an outage never reads as "not synced".
   */
  async getLatestSync(orgId?: string): Promise<AudienceSyncStatus | null> {
    try {
      const status = await request<AudienceSyncStatus | null>(
        { method: "GET", url: "/audience/sync" },
        orgId
      );
      return status ?? null;
    } catch (error) {
      if (isNoDataError(error)) return null;
      throw error;
    }
  },

  /** `GET /audience/sync[?jobId=]` - poll the most recent (or a specific) sync. */
  getSyncStatus(jobId?: string, orgId?: string) {
    return request<AudienceSyncStatus>(
      {
        method: "GET",
        url: "/audience/sync",
        params: jobId ? { jobId } : undefined,
      },
      orgId
    );
  },
};
