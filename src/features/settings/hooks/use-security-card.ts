"use client";

import { useQuery } from "@tanstack/react-query";
import { useCallback, useState } from "react";

import { useStableCallback } from "@/hooks/client/use-stable-callback";
import { authClient } from "@/lib/auth-client";

import {
  SECURITY_STATUS_STALE_TIME_MS,
  TWO_FACTOR_ENABLED,
} from "@/settings/constants/security";
import { usePasswordChange } from "@/settings/hooks/use-password-change";
import { useUserProfile } from "@/settings/hooks/use-user-profile";
import { securityQueries } from "@/settings/security.queries";
import { getProfileCardView } from "@/settings/utils/profile-card-view";
import { formatProfileDate } from "@/settings/utils/profile-dates";

/** Everything the Security card reads and does. */
export function useSecurityCard() {
  const [twoFactorOpen, setTwoFactorOpen] = useState(false);
  const profileQuery = useUserProfile();
  const password = usePasswordChange();

  // 2FA is restricted to workspace owners. The backend reports it in the
  // security status; default to hidden until we know, so a non-owner never sees
  // the 2FA affordance flash in.
  const securityStatusQuery = useQuery({
    ...securityQueries.status(),
    staleTime: SECURITY_STATUS_STALE_TIME_MS,
  });

  // After 2FA is enabled/disabled, pull a fresh session (so the cached
  // `twoFactorEnabled` the profile falls back to is current) and refetch the
  // profile the status row reads from.
  const refreshTwoFactorStatus = useStableCallback(async () => {
    if (typeof authClient.getSession === "function") {
      await authClient.getSession().catch(() => undefined);
    }
    await profileQuery.refetch();
  });
  const retry = useStableCallback(() => {
    profileQuery.refetch();
  });
  const openTwoFactor = useCallback(() => setTwoFactorOpen(true), []);

  return {
    view: getProfileCardView({
      isPending: profileQuery.isPending,
      isError: profileQuery.isError,
      isEditing: password.isEditing,
    }),
    retry,
    password,
    passwordChangedLabel: formatProfileDate(
      profileQuery.data?.passwordChangedAt,
      "long"
    ),
    twoFactor: {
      allowed:
        TWO_FACTOR_ENABLED &&
        securityStatusQuery.data?.twoFactorAllowed === true,
      enabled: profileQuery.data?.twoFactorEnabled ?? false,
      modalOpen: twoFactorOpen,
      setModalOpen: setTwoFactorOpen,
      openModal: openTwoFactor,
      refreshStatus: refreshTwoFactorStatus,
    },
  };
}
