import { queryOptions, useQuery } from "@tanstack/react-query";

import {
  audienceKeys,
  type AudienceProfile,
  audienceQueries,
  audienceService,
} from "@/audience/audience.service";
import {
  PROFILE_ACTIVITY_LIMIT,
  PROFILE_CONTRACT_ACTIVITY_LIMIT,
  PROFILE_DETAIL_INCLUDE,
  PROFILE_EMAILS_LIMIT,
  PROFILE_TRANSACTIONS_LIMIT,
  type ProfileDetailTab,
} from "@/audience/constants/profile-detail";

/** Every key sits under `profileDetailKeys.root(id)` so one prefix invalidates the page. */
export const profileDetailKeys = {
  root: (id: string) => [...audienceKeys.all, "profile", id] as const,
  tagsRoot: () => [...audienceKeys.all, "tags"] as const,
  detail: (id: string) =>
    [
      ...profileDetailKeys.root(id),
      { include: PROFILE_DETAIL_INCLUDE },
    ] as const,
  churn: (id: string) => [...profileDetailKeys.root(id), "churn"] as const,
  contractActivity: (id: string) =>
    [
      ...profileDetailKeys.root(id),
      "contract-activity",
      { limit: PROFILE_CONTRACT_ACTIVITY_LIMIT },
    ] as const,
  dappStats: (id: string) =>
    [...profileDetailKeys.root(id), "dapp-stats"] as const,
  emails: (id: string) =>
    [
      ...profileDetailKeys.root(id),
      "emails",
      { limit: PROFILE_EMAILS_LIMIT },
    ] as const,
  transactions: (id: string) =>
    [
      ...profileDetailKeys.root(id),
      "transactions",
      { limit: PROFILE_TRANSACTIONS_LIMIT },
    ] as const,
};

export const profileDetailQueries = {
  detail: (id: string) =>
    queryOptions({
      queryKey: profileDetailKeys.detail(id),
      queryFn: () =>
        audienceService.getProfile(id, {
          include: PROFILE_DETAIL_INCLUDE,
        }) as unknown as Promise<AudienceProfile>,
      retry: false,
    }),
  churn: (id: string) =>
    queryOptions({
      queryKey: profileDetailKeys.churn(id),
      queryFn: () => audienceService.getProfileChurn(id),
      retry: false,
    }),
  contractActivity: (id: string) =>
    queryOptions({
      queryKey: profileDetailKeys.contractActivity(id),
      queryFn: () =>
        audienceService.getProfileContractActivity(id, {
          limit: PROFILE_CONTRACT_ACTIVITY_LIMIT,
        }),
      retry: false,
    }),
  dappStats: (id: string) =>
    queryOptions({
      queryKey: profileDetailKeys.dappStats(id),
      queryFn: () => audienceService.getProfileDappStats(id),
      retry: false,
    }),
  emails: (id: string) =>
    queryOptions({
      queryKey: profileDetailKeys.emails(id),
      queryFn: () =>
        audienceService.getProfileEmails(id, { limit: PROFILE_EMAILS_LIMIT }),
      retry: false,
    }),
  transactions: (id: string) =>
    queryOptions({
      queryKey: profileDetailKeys.transactions(id),
      queryFn: () =>
        audienceService.getProfileTransactions(id, {
          limit: PROFILE_TRANSACTIONS_LIMIT,
        }),
      retry: false,
    }),
};

/** All server state for the profile detail page; each query waits for an id. */
export function useProfileDetailQueries(
  id: string,
  activeTab: ProfileDetailTab
) {
  const enabled = id.length > 0;
  const profile = useQuery({ ...profileDetailQueries.detail(id), enabled });
  const churn = useQuery({ ...profileDetailQueries.churn(id), enabled });
  const contractActivity = useQuery({
    ...profileDetailQueries.contractActivity(id),
    enabled,
  });
  const dappStats = useQuery({
    ...profileDetailQueries.dappStats(id),
    enabled,
  });
  const emails = useQuery({ ...profileDetailQueries.emails(id), enabled });
  const transactions = useQuery({
    ...profileDetailQueries.transactions(id),
    enabled,
  });
  const activity = useQuery({
    ...audienceQueries.profileActivity(id, { limit: PROFILE_ACTIVITY_LIMIT }),
    enabled: enabled && activeTab === "activity",
  });
  const availableTags = useQuery({
    ...audienceQueries.tags(),
    select: (rows) =>
      rows
        .map((row) => (typeof row.name === "string" ? row.name : ""))
        .filter((n) => n.length > 0),
  });

  return {
    profile,
    churn,
    contractActivity,
    dappStats,
    emails,
    transactions,
    activity,
    availableTags,
    isLoading:
      profile.isLoading ||
      churn.isLoading ||
      contractActivity.isLoading ||
      emails.isLoading ||
      transactions.isLoading,
  };
}
