import { request } from "./audience-request";
import type {
  AudienceProfileActivityPage,
  AudienceProfileChurn,
  AudienceProfileContractActivityResponse,
  AudienceProfileDappStats,
  AudienceProfileEmailPage,
  AudienceProfileHealth,
  AudienceProfileTransactionPage,
  ProfileActivityParams,
  ProfileContractActivityParams,
  ProfileEmailParams,
  ProfileTransactionParams,
} from "./contracts";

export const audienceProfileInsightsService = {
  getProfileActivity(
    id: string,
    params?: ProfileActivityParams,
    orgId?: string
  ) {
    return request<AudienceProfileActivityPage>(
      { method: "GET", url: `/audience/profiles/${id}/activity`, params },
      orgId
    );
  },

  getProfileEmails(id: string, params?: ProfileEmailParams, orgId?: string) {
    return request<AudienceProfileEmailPage>(
      { method: "GET", url: `/audience/profiles/${id}/emails`, params },
      orgId
    );
  },

  getProfileTransactions(
    id: string,
    params?: ProfileTransactionParams,
    orgId?: string
  ) {
    return request<AudienceProfileTransactionPage>(
      { method: "GET", url: `/audience/profiles/${id}/transactions`, params },
      orgId
    );
  },

  getProfileContractActivity(
    id: string,
    params?: ProfileContractActivityParams,
    orgId?: string
  ) {
    return request<AudienceProfileContractActivityResponse>(
      {
        method: "GET",
        url: `/audience/profiles/${id}/contract-activity`,
        params,
      },
      orgId
    );
  },

  getProfileDappStats(id: string, params?: { chain?: string }, orgId?: string) {
    return request<AudienceProfileDappStats>(
      {
        method: "GET",
        url: `/audience/profiles/${encodeURIComponent(id)}/dapp-stats`,
        params,
      },
      orgId
    );
  },

  getProfileHealth(id: string, orgId?: string) {
    return request<AudienceProfileHealth>(
      { method: "GET", url: `/audience/profiles/${id}/health` },
      orgId
    );
  },

  getProfileChurn(id: string, orgId?: string) {
    return request<AudienceProfileChurn>(
      { method: "GET", url: `/audience/profiles/${id}/churn` },
      orgId
    );
  },
};
