import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { useAccountOrg } from "@/hooks/client/use-account-org";
import type { Pagination } from "@/hooks/client/use-pagination";
import { usePagination } from "@/hooks/client/use-pagination";

import { useCanEditOrgSettings } from "./use-can-edit-org-settings";
import { billingQueries, type SeatUsage } from "@/billing";
import { accountQueries } from "@/settings/account.queries";
import { ROSTER_PER_PAGE } from "@/settings/constants/account-roster";
import type {
  OrganizationInvite,
  OrganizationMember,
} from "@/settings/organization-members.service";
import {
  buildTeamRows,
  type TeamRow,
  teamSeatUsage,
} from "@/settings/utils/team-roster";

const NO_MEMBERS: OrganizationMember[] = [];
const NO_INVITES: OrganizationInvite[] = [];
const SEAT_METER_STALE_MS = 60_000;

export interface TeamRoster {
  organizationId: string | null;
  isLoading: boolean;
  /** The roster could not be read (not the same as an empty roster). */
  isError: boolean;
  /** Read the roster again after a failure. */
  retry: () => void;
  /** Nothing to list: loaded, and no members or invites. */
  isEmpty: boolean;
  /**
   * The user may invite, remove, cancel, resend and change roles (owner or
   * admin). False while the role is still unknown, so no control flashes.
   */
  canEdit: boolean;
  pager: Pagination<TeamRow>;
  pendingInviteCount: number;
  /** Null when plan usage could not be read. */
  seats: SeatUsage | null;
  /** No seat is free: the backend refuses the next invite. */
  seatsFull: boolean;
}

/**
 * The team card's reads: members and pending invites as one paged roster, and
 * the seats they take. Prefers the backend's seats meter and falls back to
 * counting the roster, so the card still shows "X of Y" before the meter is
 * populated.
 */
export function useTeamRoster(): TeamRoster {
  const { organizationId } = useAccountOrg();
  const canEdit = useCanEditOrgSettings();
  const membersQuery = useQuery({
    ...accountQueries.members(organizationId),
    retry: false,
  });
  const planUsageQuery = useQuery({
    ...billingQueries.planUsage(organizationId),
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: SEAT_METER_STALE_MS,
  });

  const members = membersQuery.data?.members ?? NO_MEMBERS;
  const invites = membersQuery.data?.invites ?? NO_INVITES;
  const rows = useMemo(
    () => buildTeamRows(members, invites),
    [members, invites]
  );
  const pager = usePagination(rows, ROSTER_PER_PAGE);
  const seats = teamSeatUsage({
    memberCount: members.length,
    pendingInviteCount: invites.length,
    planUsage: planUsageQuery.data,
  });

  return {
    organizationId,
    isLoading: membersQuery.isLoading,
    isError: membersQuery.isError,
    retry: () => {
      membersQuery.refetch();
    },
    isEmpty:
      !membersQuery.isLoading && !membersQuery.isError && rows.length === 0,
    canEdit,
    pager,
    pendingInviteCount: invites.length,
    seats,
    seatsFull: seats?.isFull === true,
  };
}
