import { request } from "./campaigns-request";
import type {
  CampaignAudienceEstimate,
  CampaignAudienceSelection,
  CampaignTrackingSettings,
} from "./contracts";

export const campaignsAudienceService = {
  setAudience(id: string, body: CampaignAudienceSelection, orgId?: string) {
    // Canonical body is { profileIds, segmentIds } - both keys must be
    // present as arrays. There is no `listIds` in the contract; sending one
    // is ignored, which is how contact selections used to vanish. `all: true`
    // (send to every contact) is sent only when set, alongside the empty id
    // arrays the contract still requires.
    const payload: {
      segmentIds: string[];
      profileIds: string[];
      all?: boolean;
      excludeInternal: boolean;
    } = {
      segmentIds: Array.isArray(body.segmentIds) ? body.segmentIds : [],
      profileIds: Array.isArray(body.profileIds) ? body.profileIds : [],
      // Sent unconditionally, unlike `all`: this one has an off state that
      // must be writable.
      excludeInternal: body.excludeInternal === true,
    };
    if (body.all) payload.all = true;
    return request<{ success?: boolean }>(
      { method: "PUT", url: `/campaigns/${id}/audience`, data: payload },
      orgId
    );
  },

  getAudience(id: string, orgId?: string) {
    return request<CampaignAudienceSelection>(
      { method: "GET", url: `/campaigns/${id}/audience` },
      orgId
    );
  },

  estimateAudience(id: string, orgId?: string) {
    return request<CampaignAudienceEstimate>(
      { method: "POST", url: `/campaigns/${id}/audience/estimate` },
      orgId
    );
  },

  updateTracking(id: string, body: CampaignTrackingSettings, orgId?: string) {
    return request<{ success?: boolean }>(
      { method: "PUT", url: `/campaigns/${id}/tracking`, data: body },
      orgId
    );
  },

  getTracking(id: string, orgId?: string) {
    return request<CampaignTrackingSettings>(
      { method: "GET", url: `/campaigns/${id}/tracking` },
      orgId
    );
  },
};
