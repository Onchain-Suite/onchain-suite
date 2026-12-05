import { isJsonObject } from "@/lib/utils";

import { extractList, isNoDataError, request } from "./campaigns-request";
import type {
  CampaignActivityParams,
  CampaignCalendarItem,
  CampaignTypeItem,
  CampaignValidateResult,
  ListCampaignsParams,
  SendPreflight,
} from "./contracts";
import type { Campaign } from "./types/campaign";
import {
  toApiCampaignStatus,
  toApiCampaignType,
  toCampaign,
  toUiCampaignType,
} from "./utils/campaign-mappers";
import type { PresendResult } from "@/presend";

export const campaignsCoreService = {
  listCampaigns(params?: ListCampaignsParams, orgId?: string) {
    return request<unknown>({ method: "GET", url: "/campaigns", params }, orgId)
      .then((d) => extractList(d).map(toCampaign))
      .catch((e) => {
        if (isNoDataError(e)) return [] as Campaign[];
        throw e;
      });
  },

  createCampaign(body: Record<string, unknown>, orgId?: string) {
    const nextBody: Record<string, unknown> = { ...body };
    if ("type" in nextBody) {
      const mappedType = toApiCampaignType(nextBody.type);
      if (mappedType) nextBody.type = mappedType;
    }
    if ("status" in nextBody) {
      const mappedStatus = toApiCampaignStatus(nextBody.status);
      if (mappedStatus) nextBody.status = mappedStatus;
    }
    return request<unknown>(
      { method: "POST", url: "/campaigns", data: nextBody },
      orgId
    ).then(toCampaign);
  },

  getCampaign(id: string, orgId?: string) {
    return request<unknown>(
      { method: "GET", url: `/campaigns/${id}` },
      orgId
    ).then(toCampaign);
  },

  updateCampaign(id: string, body: Record<string, unknown>, orgId?: string) {
    const nextBody: Record<string, unknown> = { ...body };
    if ("type" in nextBody) {
      const mappedType = toApiCampaignType(nextBody.type);
      if (mappedType) nextBody.type = mappedType;
    }
    if ("status" in nextBody) {
      const mappedStatus = toApiCampaignStatus(nextBody.status);
      if (mappedStatus) nextBody.status = mappedStatus;
    }
    return request<unknown>(
      { method: "PUT", url: `/campaigns/${id}`, data: nextBody },
      orgId
    ).then(toCampaign);
  },

  autosaveCampaign(id: string, body: Record<string, unknown>, orgId?: string) {
    return request<{ success?: boolean }>(
      { method: "POST", url: `/campaigns/${id}/autosave`, data: body },
      orgId
    );
  },

  validateCampaign(id: string, orgId?: string) {
    return request<CampaignValidateResult>(
      { method: "POST", url: `/campaigns/${id}/validate` },
      orgId
    );
  },

  duplicateCampaign(id: string, orgId?: string) {
    return request<unknown>(
      { method: "POST", url: `/campaigns/${id}/duplicate` },
      orgId
    ).then(toCampaign);
  },

  deleteCampaign(id: string, orgId?: string) {
    return request<{ success?: boolean }>(
      { method: "DELETE", url: `/campaigns/${id}` },
      orgId
    );
  },

  cancelCampaign(id: string, orgId?: string) {
    return request<{ success?: boolean }>(
      { method: "POST", url: `/campaigns/${id}/cancel` },
      orgId
    );
  },

  getEvents(id: string, orgId?: string) {
    return request<unknown>(
      { method: "GET", url: `/campaigns/${id}/events` },
      orgId
    ).then((d) => extractList(d));
  },

  /**
   * Per-recipient engagement activity for THIS campaign - the "Recent activity"
   * feed (who opened/clicked/unsubscribed/bounced). Distinct from getEvents,
   * which is the campaign lifecycle timeline. BACKEND: needs a read endpoint
   * `GET /campaigns/{id}/activity?page=&limit=` returning
   * `{ data: [{ contact: { walletAddress?, ens?, email? }, type:
   * "opened"|"clicked"|"unsubscribed"|"bounced", channel, at }], meta }`.
   * Swallows errors (returns []) so the feed shows an empty state until it
   * ships rather than surfacing a 404.
   */
  getActivity(id: string, params?: CampaignActivityParams, orgId?: string) {
    return request<unknown>(
      { method: "GET", url: `/campaigns/${id}/activity`, params },
      orgId
    )
      .then((d) => extractList(d))
      .catch(() => [] as unknown[]);
  },

  /**
   * `GET /campaigns/:id/send-preflight` - who will actually be mailed after
   * suppression and sunset, with the sunset share broken out.
   */
  getSendPreflight(id: string, orgId?: string) {
    return request<SendPreflight>(
      { method: "GET", url: `/campaigns/${id}/send-preflight` },
      orgId
    );
  },

  /**
   * Run the pre-send checks without launching. Always the full rule set,
   * whatever the backend flag; renders the campaign once, so it can take a
   * second or two on a cold DNS cache.
   */
  getPresendCheck(id: string, orgId?: string) {
    return request<PresendResult>(
      { method: "GET", url: `/campaigns/${id}/presend-check` },
      orgId
    );
  },

  /**
   * Launch now, or queue at the saved schedule. `acknowledgedWarnings` must
   * list EVERY current pre-send warn code; otherwise the backend answers 409
   * PRESEND_ACK_REQUIRED (and 422 VALIDATION_FAILED with `checks` on a block).
   * Omitted when nothing was acknowledged, so an older backend sees the same
   * body-less request it always did.
   */
  launchCampaign(id: string, orgId?: string, acknowledgedWarnings?: string[]) {
    return request<{ success?: boolean }>(
      {
        method: "POST",
        url: `/campaigns/${id}/launch`,
        ...(acknowledgedWarnings ? { data: { acknowledgedWarnings } } : {}),
      },
      orgId
    );
  },

  /**
   * Ensure the campaign has its delivery channel enabled - the launch
   * validator rejects campaigns with an empty `channelsUsed` ("At least one
   * channel is required"). `PUT /campaigns/{id}/channels` is documented for
   * smart-campaign channels (inapp/telegram/discord/x), so if it rejects a
   * value (e.g. "email"), fall back to the campaign-update path.
   */
  async ensureChannels(id: string, channelsUsed: string[], orgId?: string) {
    try {
      await request<unknown>(
        {
          method: "PUT",
          url: `/campaigns/${id}/channels`,
          data: { channelsUsed },
        },
        orgId
      );
    } catch {
      await request<unknown>(
        { method: "PUT", url: `/campaigns/${id}`, data: { channelsUsed } },
        orgId
      );
    }
  },

  getCalendar(orgId?: string) {
    return request<unknown>(
      { method: "GET", url: "/campaigns/calendar" },
      orgId
    ).then((d) =>
      extractList(d).map((item) => {
        const obj = isJsonObject(item) ? item : {};
        return {
          id: String(obj.id ?? ""),
          name: String(obj.name ?? ""),
          status: typeof obj.status === "string" ? obj.status : undefined,
          scheduledFor:
            typeof obj.scheduledFor === "string" ? obj.scheduledFor : undefined,
          sentAt: typeof obj.sentAt === "string" ? obj.sentAt : undefined,
          ...obj,
        } as CampaignCalendarItem;
      })
    );
  },

  listCampaignTypes(orgId?: string) {
    return request<unknown>(
      { method: "GET", url: "/campaign-types" },
      orgId
    ).then((d) =>
      extractList(d).map((t) => {
        const obj = isJsonObject(t) ? t : {};
        const rawId = String(obj.id ?? obj.value ?? "");
        const normalizedId = toUiCampaignType(rawId) ?? rawId;
        const rest: Record<string, unknown> = { ...obj };
        delete rest.id;
        delete rest.value;
        delete rest.label;
        return {
          ...rest,
          id: normalizedId,
          label: obj.label ? String(obj.label) : undefined,
        } as CampaignTypeItem;
      })
    );
  },
};
