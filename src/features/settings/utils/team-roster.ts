import { includedSeatsForPlan, type SeatUsage, seatUsage } from "@/billing";
import type { PlanUsageResponse } from "@/billing/contracts";
import type {
  OrganizationInvite,
  OrganizationMember,
} from "@/settings/organization-members.service";

/** A roster row: members and pending invites share one paginated list. */
export type TeamRow =
  | { kind: "member"; member: OrganizationMember }
  | { kind: "invite"; invite: OrganizationInvite };

/** Members first, then pending invites, each tagged with its kind. */
export function buildTeamRows(
  members: OrganizationMember[],
  invites: OrganizationInvite[]
): TeamRow[] {
  return [
    ...members.map((member) => ({ kind: "member" as const, member })),
    ...invites.map((invite) => ({ kind: "invite" as const, invite })),
  ];
}

export function teamRowKey(row: TeamRow): string {
  return row.kind === "member" ? row.member.userId : row.invite.id;
}

/** "EDITOR" to "Editor". */
export function roleOptionLabel(role: string): string {
  return role.charAt(0) + role.slice(1).toLowerCase();
}

/** The upper-cased first character of a name or email ("" for empty text). */
export function avatarInitial(text: string): string {
  return text.charAt(0).toUpperCase();
}

/** A member's name, or their email when they have none. */
export function memberDisplayName(
  member: Pick<OrganizationMember, "name" | "email">
): string {
  return member.name || member.email;
}

interface TeamSeatsInput {
  memberCount: number;
  pendingInviteCount: number;
  planUsage: PlanUsageResponse | undefined;
}

/**
 * Seats taken against the seat limit. Prefers the backend's seats meter and
 * falls back to counting members against the plan's included seats. Pending
 * invites are not in the backend's meter, so they are added here. A meter's
 * real 0 is kept (it is not replaced by the roster count). Null when no limit
 * is known, so the card says nothing rather than guessing.
 */
export function teamSeatUsage({
  memberCount,
  pendingInviteCount,
  planUsage,
}: TeamSeatsInput): SeatUsage | null {
  const meter = planUsage?.meters?.seats;
  return seatUsage({
    members: meter?.used ?? memberCount,
    pendingInvites: pendingInviteCount,
    limit:
      meter?.limit ??
      (planUsage?.plan ? includedSeatsForPlan(planUsage.plan) : undefined),
  });
}
