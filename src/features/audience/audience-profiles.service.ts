import { isNoDataError, request } from "./audience-request";
import type {
  AddProfileTagsBody,
  AudienceOverview,
  AudienceProfile,
  AudienceSuccessResult,
  DeleteAllProfilesResult,
  EmailDomainSummary,
  EnrichProfileBody,
  ListProfilesParams,
  ListProfilesResponse,
  WalletOnchainSummaryMap,
} from "./contracts";

export const audienceProfilesService = {
  getOverview(orgId?: string) {
    return request<AudienceOverview>(
      { method: "GET", url: "/audience/overview" },
      orgId
    );
  },

  /** Company-vs-consumer email domain counts, computed server-side. */
  getEmailDomainSummary(options?: { signal?: AbortSignal }, orgId?: string) {
    return request<EmailDomainSummary>(
      {
        method: "GET",
        url: "/audience/email-domains/summary",
        signal: options?.signal,
      },
      orgId
    );
  },

  listProfiles(
    params?: ListProfilesParams,
    orgId?: string,
    options?: { signal?: AbortSignal }
  ) {
    const normalizedParams: ListProfilesParams = {
      page: params?.page,
      ...params,
      limit:
        typeof params?.limit === "number" && params.limit > 0
          ? Math.min(params.limit, 200)
          : 200,
    };
    return request<ListProfilesResponse>(
      {
        method: "GET",
        url: "/audience/profiles",
        params: normalizedParams,
        signal: options?.signal,
      },
      orgId
    ).catch((e) => {
      if (isNoDataError(e)) return { items: [] as AudienceProfile[] };
      throw e;
    });
  },

  /**
   * What each wallet interacts with on-chain, for one audience page - the chains
   * it has activity on (Chains column) and the DeFi protocols it holds positions
   * in (Apps column). Backs both columns from one request. POST (not GET)
   * because a page of wallet addresses overflows a query string; the backend
   * caps the batch at 200. Keyed by lowercased wallet address; wallets with no
   * activity are absent. A 404 (endpoint not deployed yet) resolves to `{}` so
   * the columns degrade to empty rather than erroring the whole table.
   */
  getWalletOnchainSummary(wallets: string[], orgId?: string) {
    const clean = Array.from(
      new Set(
        wallets
          .filter(
            (w): w is string => typeof w === "string" && w.trim().length > 0
          )
          .map((w) => w.trim())
      )
    );
    const empty: WalletOnchainSummaryMap = {};
    if (clean.length === 0) return Promise.resolve(empty);
    return request<WalletOnchainSummaryMap>(
      {
        method: "POST",
        url: "/audience/wallets/onchain-summary",
        data: { wallets: clean },
      },
      orgId
    ).catch((e) => {
      if (isNoDataError(e)) return empty;
      throw e;
    });
  },

  createProfile(body: Record<string, unknown>, orgId?: string) {
    return request<AudienceProfile>(
      { method: "POST", url: "/audience/profiles", data: body },
      orgId
    );
  },

  getProfile(id: string, params?: { include?: string }, orgId?: string) {
    return request<AudienceProfile>(
      { method: "GET", url: `/audience/profiles/${id}`, params },
      orgId
    );
  },

  updateProfile(id: string, body: Record<string, unknown>, orgId?: string) {
    return request<AudienceProfile>(
      { method: "PUT", url: `/audience/profiles/${id}`, data: body },
      orgId
    );
  },

  deleteProfile(id: string, orgId?: string) {
    return request<AudienceSuccessResult>(
      { method: "DELETE", url: `/audience/profiles/${id}` },
      orgId
    );
  },

  /**
   * Delete EVERY contact in the org (`DELETE /audience/profiles`, OWNER/ADMIN).
   * `confirmCount` must equal the current contact count or the backend returns
   * 400 `CONTACT_COUNT_MISMATCH { expected, received }` so the UI can re-prompt
   * with the real number - there is no undo.
   */
  deleteAllProfiles(confirmCount: number, orgId?: string) {
    return request<DeleteAllProfilesResult>(
      {
        method: "DELETE",
        url: "/audience/profiles",
        data: { confirmCount },
      },
      orgId
    );
  },

  addTagsToProfile(id: string, body: AddProfileTagsBody, orgId?: string) {
    return request<AudienceSuccessResult>(
      { method: "PUT", url: `/audience/profiles/${id}/tags`, data: body },
      orgId
    );
  },

  removeTagFromProfile(id: string, tagName: string, orgId?: string) {
    return request<AudienceSuccessResult>(
      {
        method: "DELETE",
        url: `/audience/profiles/${id}/tags/${encodeURIComponent(tagName)}`,
      },
      orgId
    );
  },

  enrichProfile(id: string, body?: EnrichProfileBody, orgId?: string) {
    return request<{ jobId: string }>(
      {
        method: "POST",
        url: `/audience/profiles/${id}/enrich`,
        data: body ?? {},
      },
      orgId
    );
  },
};
