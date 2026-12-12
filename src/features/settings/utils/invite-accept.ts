import { ORG_SELECTION_COOKIE } from "@/lib/utils";

import {
  INVITE_ALREADY_ACCEPTED_COPY,
  INVITE_ALREADY_ACCEPTED_STATUS,
  INVITE_COOKIE_MAX_AGE_S,
  INVITE_FAILED_FALLBACK_MESSAGE,
  INVITE_FAILED_TITLE,
  INVITE_INVALID_COPY,
  INVITE_INVALID_STATUSES,
  ONBOARDING_COMPLETE_COOKIE,
} from "../constants/invite-accept";
import { OrganizationMembersError } from "../organization-members.service";
import type { AcceptErrorState } from "../types/invite-accept";
import type { AcceptInviteResult } from "../types/organization-members";

/**
 * Maps `POST /invites/{token}/accept` failures to explicit, user-readable
 * states (expired/invalid link vs. already accepted vs. everything else).
 */
export function toAcceptErrorState(error: unknown): AcceptErrorState {
  const status =
    error instanceof OrganizationMembersError ? error.status : null;
  if (status !== null && INVITE_INVALID_STATUSES.includes(status)) {
    return { phase: "error", ...INVITE_INVALID_COPY };
  }
  if (status === INVITE_ALREADY_ACCEPTED_STATUS) {
    return { phase: "error", ...INVITE_ALREADY_ACCEPTED_COPY };
  }
  return {
    phase: "error",
    title: INVITE_FAILED_TITLE,
    message:
      error instanceof Error && error.message.trim().length > 0
        ? error.message
        : INVITE_FAILED_FALLBACK_MESSAGE,
  };
}

/** "OWNER" becomes "Owner"; an absent role has no label. */
export function formatInviteRole(role: string | null): string | null {
  if (!role) return null;
  return `${role.charAt(0)}${role.slice(1).toLowerCase()}`;
}

/** The sign-in URL that returns to this invite afterwards. */
export function inviteLoginRedirect(loginRoute: string, token: string): string {
  const redirectTo = encodeURIComponent(`/invite/${encodeURIComponent(token)}`);
  return `${loginRoute}?redirectTo=${redirectTo}`;
}

/**
 * Invited members skip onboarding entirely (accept marks onboarding COMPLETE
 * server-side and binds sessions to the inviting org); mirror that locally.
 */
export function writeInviteAcceptedCookies(result: AcceptInviteResult): void {
  const attrs = `Path=/; Max-Age=${INVITE_COOKIE_MAX_AGE_S}; SameSite=Lax`;
  document.cookie = `${ONBOARDING_COMPLETE_COOKIE}=1; ${attrs}`;
  if (result.organizationId) {
    document.cookie = `${ORG_SELECTION_COOKIE}=${encodeURIComponent(
      result.organizationId
    )}; ${attrs}`;
  }
}
