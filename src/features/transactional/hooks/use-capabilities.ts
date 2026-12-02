"use client";

import { useQueries } from "@tanstack/react-query";

import { capabilitiesService } from "../capabilities.service";
import {
  type Capability,
  capabilityKeys,
  type TransactionalPart,
} from "../utils/capabilities";
import { useAccountOrg } from "@/features/settings/components/account/use-account-org";

const PARTS: TransactionalPart[] = ["templates", "otp", "settings"];

/**
 * Which of Templates, One-time codes and Settings this backend serves. Asked
 * once per workspace per session: a backend does not grow routes while a tab
 * is open, and the next deploy is a reload away.
 */
export function useTransactionalCapabilities(): Record<
  TransactionalPart,
  Capability
> {
  const { organizationId } = useAccountOrg();
  const results = useQueries({
    queries: PARTS.map((part) => ({
      queryKey: capabilityKeys.part(organizationId, part),
      enabled: Boolean(organizationId),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        capabilitiesService.probe(part, organizationId ?? undefined, signal),
      staleTime: Infinity,
      gcTime: Infinity,
      retry: false,
    })),
  });
  return {
    templates: results[0].data ?? "checking",
    otp: results[1].data ?? "checking",
    settings: results[2].data ?? "checking",
  };
}
