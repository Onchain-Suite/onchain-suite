"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { inAppQueries } from "@/settings/inapp.service";
import { inAppProxyRequest } from "@/settings/inapp-proxy.service";
import {
  buildOriginRequestBody,
  buildTestPushPayload,
  type TestPushDraft,
} from "@/settings/utils/inapp-settings-format";
import type { InAppEnvironment } from "@/settings/utils/inapp-status";

const errorMessage = (err: unknown, fallback: string) =>
  err instanceof Error ? err.message : fallback;

export interface AddOriginVariables {
  origin: string;
  environment: InAppEnvironment;
}

/** Add/remove allowed origins; invalidates the origins query. */
export const useInAppOriginMutations = (orgId: string | null) => {
  const queryClient = useQueryClient();
  const invalidateOrigins = () =>
    queryClient.invalidateQueries({
      queryKey: inAppQueries.origins(orgId).queryKey,
    });

  const addOrigin = useMutation({
    mutationFn: async ({ origin, environment }: AddOriginVariables) => {
      if (!orgId) throw new Error("No active organization");
      return inAppProxyRequest({
        url: "/api/v1/integrations/inapp/origins",
        method: "POST",
        orgId,
        body: buildOriginRequestBody(origin, environment),
      });
    },
    onSuccess: async () => {
      toast.success("Origin added");
      await invalidateOrigins();
    },
    onError: (err) => toast.error(errorMessage(err, "Failed to add origin")),
  });

  const removeOrigin = useMutation({
    mutationFn: async (originId: string) => {
      if (!orgId) throw new Error("No active organization");
      return inAppProxyRequest({
        url: `/api/v1/integrations/inapp/origins/${encodeURIComponent(originId)}`,
        method: "DELETE",
        orgId,
      });
    },
    onSuccess: async () => {
      toast.success("Origin removed");
      await invalidateOrigins();
    },
    onError: (err) => toast.error(errorMessage(err, "Failed to remove origin")),
  });

  return { addOrigin, removeOrigin };
};

export const useInAppTestPushMutation = (orgId: string | null) =>
  useMutation({
    mutationFn: async (draft: TestPushDraft) => {
      if (!orgId) throw new Error("No active organization");
      return inAppProxyRequest({
        url: "/api/v1/integrations/inapp/test-push",
        method: "POST",
        orgId,
        body: buildTestPushPayload(draft),
      });
    },
    onSuccess: () => toast.success("Test push sent"),
    onError: (err) =>
      toast.error(errorMessage(err, "Failed to send test push")),
  });
