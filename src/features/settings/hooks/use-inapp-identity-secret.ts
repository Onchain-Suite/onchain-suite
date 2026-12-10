"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { inAppKeys } from "@/settings/inapp.service";
import { inAppProxyRequest } from "@/settings/inapp-proxy.service";
import {
  type IdentitySecretEnvironment,
  normalizeIdentitySecretStatus,
  normalizeRotatedSecret,
  type RotatedIdentitySecret,
} from "@/settings/utils/inapp-identity";

const IDENTITY_URL = "/api/v1/integrations/inapp/identity";

export const inAppIdentityKey = (orgId: string | null) =>
  [...inAppKeys.all, "identity", orgId] as const;

/**
 * The web2 user signing secret: per-environment status, plus rotate. The new
 * secret is held only in component state until the user dismisses it; the
 * backend never returns it again.
 */
export const useInAppIdentitySecret = (orgId: string | null) => {
  const queryClient = useQueryClient();
  const [revealed, setRevealed] = useState<RotatedIdentitySecret | null>(null);

  const statusQuery = useQuery({
    queryKey: inAppIdentityKey(orgId),
    enabled: Boolean(orgId),
    retry: false,
    queryFn: async () =>
      normalizeIdentitySecretStatus(
        await inAppProxyRequest({
          url: IDENTITY_URL,
          method: "GET",
          orgId: orgId ?? "",
        })
      ),
  });

  const rotate = useMutation({
    mutationFn: async (environment: IdentitySecretEnvironment) => {
      if (!orgId) throw new Error("No active organization");
      const raw = await inAppProxyRequest({
        url: `${IDENTITY_URL}/secret/rotate`,
        method: "POST",
        orgId,
        body: { environment },
      });
      const secret = normalizeRotatedSecret(raw, environment);
      if (!secret) throw new Error("The server did not return a secret");
      return secret;
    },
    onSuccess: async (secret) => {
      setRevealed(secret);
      toast.success("User signing secret created. Copy it now.");
      await queryClient.invalidateQueries({
        queryKey: inAppIdentityKey(orgId),
      });
    },
    onError: (err) =>
      toast.error(
        err instanceof Error ? err.message : "Failed to create the secret"
      ),
  });

  return {
    statusQuery,
    rotate,
    revealed,
    dismissRevealed: () => setRevealed(null),
  };
};
