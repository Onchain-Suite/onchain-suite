"use client";

import { useQuery } from "@tanstack/react-query";

import { getSelectedOrganizationId } from "@/lib/utils";

import { sendingApprovalQueries } from "../sending-approval.service";

/**
 * The workspace's sending-approval state. Shared by the settings section and
 * the app-wide banner, so one request serves both. A failed read (an older
 * backend without the route) is treated as "nothing to show".
 */
export function useSendingApproval() {
  const orgId = getSelectedOrganizationId();
  return useQuery({
    ...sendingApprovalQueries.detail(orgId),
    enabled: Boolean(orgId),
  });
}
