import { useMutation } from "@tanstack/react-query";
import { useMemo } from "react";
import { toast } from "sonner";

import { apiClient } from "@/lib/api-client";

import { useTeamInvalidate } from "./use-team-invalidate";
import { NO_ORGANIZATION_MESSAGE } from "@/settings/constants/team";
import {
  type AssignableRole,
  organizationMembersService,
} from "@/settings/organization-members.service";
import { errorOrFallback } from "@/settings/utils/error-or-fallback";

interface ActionOptions {
  onSuccess?: () => void;
}

interface MemberRoleChange {
  userId: string;
  role: AssignableRole;
}

export interface TeamRowActions {
  changeRole: (change: MemberRoleChange) => void;
  /** `onSuccess` runs once the member is gone and the roster re-read. */
  removeMember: (userId: string, options?: ActionOptions) => void;
  resendInvite: (inviteId: string) => void;
  /** `onSuccess` runs once the invite is gone and the roster re-read. */
  cancelInvite: (inviteId: string, options?: ActionOptions) => void;
  removing: boolean;
  resending: boolean;
  cancelling: boolean;
}

/** What each roster row can do: change a role, remove, resend or cancel. */
export function useTeamRowActions(
  organizationId: string | null
): TeamRowActions {
  const invalidate = useTeamInvalidate(organizationId);

  const roleMutation = useMutation({
    mutationFn: (input: MemberRoleChange) => {
      if (!organizationId) throw new Error(NO_ORGANIZATION_MESSAGE);
      return organizationMembersService.updateMember(
        organizationId,
        input.userId,
        { role: input.role }
      );
    },
    onSuccess: async () => {
      await invalidate();
      toast.success("Role updated");
    },
    onError: (e: unknown) =>
      toast.error(errorOrFallback(e, "Failed to update role")),
  });

  const removeMutation = useMutation({
    mutationFn: (userId: string) => {
      if (!organizationId) throw new Error(NO_ORGANIZATION_MESSAGE);
      return organizationMembersService.removeMember(organizationId, userId);
    },
    onSuccess: async () => {
      await invalidate();
      toast.success("Member removed");
    },
    onError: (e: unknown) =>
      toast.error(errorOrFallback(e, "Failed to remove member")),
  });

  const resendMutation = useMutation({
    mutationFn: (inviteId: string) => {
      if (!organizationId) throw new Error(NO_ORGANIZATION_MESSAGE);
      return organizationMembersService.resendInvite(organizationId, inviteId);
    },
    onSuccess: async () => {
      await invalidate();
      toast.success("Invite resent");
    },
    onError: (e: unknown) =>
      toast.error(errorOrFallback(e, "Failed to resend invite")),
  });

  const cancelMutation = useMutation({
    mutationFn: (inviteId: string) => {
      if (!organizationId) throw new Error(NO_ORGANIZATION_MESSAGE);
      return apiClient.delete(
        `/organizations/${organizationId}/invites/${inviteId}`,
        { headers: { "x-org-id": organizationId } }
      );
    },
    onSuccess: async () => {
      await invalidate();
      toast.success("Invite cancelled");
    },
    onError: (e: unknown) =>
      toast.error(errorOrFallback(e, "Failed to cancel invite")),
  });

  const changeRole = roleMutation.mutate;
  const removeMember = removeMutation.mutate;
  const resendInvite = resendMutation.mutate;
  const cancelInvite = cancelMutation.mutate;
  const removing = removeMutation.isPending;
  const resending = resendMutation.isPending;
  const cancelling = cancelMutation.isPending;

  return useMemo(
    () => ({
      changeRole,
      removeMember,
      resendInvite,
      cancelInvite,
      removing,
      resending,
      cancelling,
    }),
    [
      changeRole,
      removeMember,
      resendInvite,
      cancelInvite,
      removing,
      resending,
      cancelling,
    ]
  );
}
