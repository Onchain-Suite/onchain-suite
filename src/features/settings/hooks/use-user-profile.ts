"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { apiClient } from "@/lib/api-client";
import { authClient } from "@/lib/auth-client";
import { isJsonObject } from "@/lib/utils";

import { userProfileKeys } from "@/settings/profile.queries";
import { normalizeUserProfile } from "@/settings/utils/user-profile-normalize";

export function useUserProfile() {
  const { data: session, isPending } = authClient.useSession();
  const fallbackTimezone = useMemo(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    []
  );
  const sessionUser = useMemo(
    () =>
      isJsonObject(session?.user)
        ? (session.user as Record<string, unknown>)
        : null,
    [session?.user]
  );

  const query = useQuery({
    queryKey: userProfileKeys.detail(),
    queryFn: async () => {
      const response = await apiClient.get("/user/profile", {
        headers: {
          "x-onchain-silent-error": "1",
        },
      });
      return normalizeUserProfile(response.data, sessionUser, fallbackTimezone);
    },
    enabled: !isPending,
    retry: false,
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  return {
    ...query,
    data: query.data,
  };
}
