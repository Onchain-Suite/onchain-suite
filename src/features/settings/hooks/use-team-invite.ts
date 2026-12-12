import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { useTeamInvalidate } from "./use-team-invalidate";
import {
  DEFAULT_INVITE_DRAFT,
  INVALID_INVITE_EMAIL_MESSAGE,
  NO_ORGANIZATION_MESSAGE,
} from "@/settings/constants/team";
import {
  type AssignableRole,
  type CreateInviteBody,
  isSeatLimitError,
  organizationMembersService,
  SEATS_FULL_MESSAGE,
} from "@/settings/organization-members.service";
import { parseEmailInput } from "@/settings/utils/email-input";
import { errorOrFallback } from "@/settings/utils/error-or-fallback";

export interface TeamInvite {
  inviting: boolean;
  open: () => void;
  /** Close the form and drop what was typed. */
  close: () => void;
  draft: CreateInviteBody;
  setEmail: (email: string) => void;
  setRole: (role: AssignableRole) => void;
  submit: () => void;
  isPending: boolean;
}

/** The invite form: open state, draft, and the create call. */
export function useTeamInvite(organizationId: string | null): TeamInvite {
  const invalidate = useTeamInvalidate(organizationId);
  const [inviting, setInviting] = useState(false);
  const [draft, setDraft] = useState(DEFAULT_INVITE_DRAFT);

  const inviteMutation = useMutation({
    mutationFn: async () => {
      if (!organizationId) throw new Error(NO_ORGANIZATION_MESSAGE);
      const email = parseEmailInput(draft.email);
      if (!email) throw new Error(INVALID_INVITE_EMAIL_MESSAGE);
      return organizationMembersService.createInvite(organizationId, {
        email,
        role: draft.role,
      });
    },
    onSuccess: async () => {
      await invalidate();
      setInviting(false);
      setDraft(DEFAULT_INVITE_DRAFT);
      toast.success("Invite sent");
    },
    onError: (e: unknown) => {
      // Someone else may have taken the last seat since this card loaded: say
      // where a seat is added, and re-read so the card shows it as full.
      if (isSeatLimitError(e)) {
        toast.error(SEATS_FULL_MESSAGE);
        invalidate().catch(() => undefined);
        return;
      }
      toast.error(errorOrFallback(e, "Failed to send invite"));
    },
  });

  return {
    inviting,
    open: () => setInviting(true),
    close: () => {
      setInviting(false);
      setDraft(DEFAULT_INVITE_DRAFT);
    },
    draft,
    setEmail: (email) => setDraft((d) => ({ ...d, email })),
    setRole: (role) => setDraft((d) => ({ ...d, role })),
    submit: () => inviteMutation.mutate(),
    isPending: inviteMutation.isPending,
  };
}
