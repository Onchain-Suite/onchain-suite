"use client";

import { useQueries } from "@tanstack/react-query";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import { capabilityQueries } from "../capabilities.queries";
import type { Capability, TransactionalPart } from "../utils/capabilities";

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
    queries: PARTS.map((part) => capabilityQueries.part(organizationId, part)),
  });
  return {
    templates: results[0].data ?? "checking",
    otp: results[1].data ?? "checking",
    settings: results[2].data ?? "checking",
  };
}
