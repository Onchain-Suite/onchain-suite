import { request } from "./audience-request";
import type {
  AudienceSuccessResult,
  AudienceSuppression,
  AudienceSuppressionsParams,
  AudienceSuppressionsResponse,
} from "./contracts";

export const audienceSuppressionsService = {
  /** `GET /audience/suppressions` - the email suppression list. */
  listSuppressions(params?: AudienceSuppressionsParams, orgId?: string) {
    return request<AudienceSuppressionsResponse | AudienceSuppression[]>(
      { method: "GET", url: "/audience/suppressions", params },
      orgId
    ).then((res) =>
      Array.isArray(res)
        ? { items: res, total: res.length }
        : { items: res.items ?? [], total: res.total, page: res.page }
    );
  },

  /** `DELETE /audience/suppressions/{contactId}` - un-suppress (reinstate). */
  reinstateSuppression(contactId: string, orgId?: string) {
    return request<AudienceSuccessResult>(
      {
        method: "DELETE",
        url: `/audience/suppressions/${encodeURIComponent(contactId)}`,
      },
      orgId
    );
  },

  /** `POST /audience/suppressions` - manually suppress an existing contact's email. */
  suppressEmail(email: string, orgId?: string) {
    return request<AudienceSuccessResult>(
      { method: "POST", url: "/audience/suppressions", data: { email } },
      orgId
    );
  },
};
