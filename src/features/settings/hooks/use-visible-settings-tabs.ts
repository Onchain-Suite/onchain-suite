"use client";

import { useMemo } from "react";

import { useMyOrgRole } from "@/hooks/client/use-my-org-role";

import { tabs } from "../utils";
import { approvalApplies } from "../utils/sending-approval";
import { filterVisibleTabs } from "../utils/settings-tabs";
import { useSendingApproval } from "./use-sending-approval";
import { useContactFields } from "@/audience";

/**
 * Which settings tabs this viewer sees. Role null (loading/unknown) counts as
 * neither owner nor admin, so gated tabs never flash for members.
 */
export function useVisibleSettingsTabs() {
  const { role } = useMyOrgRole();
  const isOwner = role === "OWNER";
  const isAdmin = isOwner || role === "ADMIN";
  // Sending approval shows only for a workspace the gate applies to (new
  // since the gate shipped, not grandfathered).
  const approval = useSendingApproval();
  const showSending = approvalApplies(approval.data);
  // Contact fields shows once the backend answers with the feature. A 404
  // (older backend) keeps the tab hidden with no error; any other failed read
  // still shows it, so the panel can offer a retry.
  const contactFields = useContactFields();
  const showFields = contactFields.supported || contactFields.query.isError;

  const visibleTabs = useMemo(
    () =>
      filterVisibleTabs(tabs, { isOwner, isAdmin, showSending, showFields }),
    [isOwner, isAdmin, showSending, showFields]
  );
  const visibleIds = useMemo(
    () => new Set(visibleTabs.map((t) => t.id)),
    [visibleTabs]
  );

  return { visibleTabs, visibleIds, isOwner, isAdmin, showFields };
}
