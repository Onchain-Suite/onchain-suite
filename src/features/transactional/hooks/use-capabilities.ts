"use client";

import { useQueries } from "@tanstack/react-query";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import { capabilityQueries } from "../capabilities.queries";
import type { Capability, TransactionalPart } from "../utils/capabilities";

const PARTS: TransactionalPart[] = [
  "templates",
  "otp",
  "settings",
  "layouts",
  "triggers",
  "simulator",
  "templateFilter",
];

/**
 * Which parts of Transactional this backend serves, including the drafted
 * ones (layouts, chain triggers, simulator addresses, the log's template
 * filter). Asked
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
  return Object.fromEntries(
    PARTS.map((part, i) => [part, results[i].data ?? "checking"])
  ) as Record<TransactionalPart, Capability>;
}
