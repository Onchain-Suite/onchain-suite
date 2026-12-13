import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { useSenderListInvalidate } from "./use-sender-list-invalidate";
import { SENDER_EMAIL_ERROR } from "@/settings/constants/sender-identities";
import { senderIdentitiesService } from "@/settings/sender-identities.service";
import { parseEmailInput } from "@/settings/utils/email-input";
import { errorOrFallback } from "@/settings/utils/error-or-fallback";

export interface SenderDraft {
  email: string;
  name: string;
}

const EMPTY_DRAFT: SenderDraft = { email: "", name: "" };

export interface SenderAddForm {
  adding: boolean;
  open: () => void;
  /** Close the form and drop what was typed. */
  close: () => void;
  draft: SenderDraft;
  setEmail: (email: string) => void;
  setName: (name: string) => void;
  submit: () => void;
  isPending: boolean;
}

/** The "Add sender" form: open state, draft text and the create call. */
export function useSenderAddForm(organizationId: string | null): SenderAddForm {
  const invalidate = useSenderListInvalidate(organizationId);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState(EMPTY_DRAFT);

  const addMutation = useMutation({
    mutationFn: async () => {
      const email = parseEmailInput(draft.email);
      if (!email) throw new Error(SENDER_EMAIL_ERROR);
      return senderIdentitiesService.createSenderIdentity(
        { email, name: draft.name.trim() || undefined },
        organizationId ?? undefined
      );
    },
    onSuccess: async () => {
      await invalidate();
      setAdding(false);
      setDraft(EMPTY_DRAFT);
      toast.success("Sender added");
    },
    onError: (e: unknown) =>
      toast.error(errorOrFallback(e, "Failed to add sender")),
  });

  return {
    adding,
    open: () => setAdding(true),
    close: () => {
      setAdding(false);
      setDraft(EMPTY_DRAFT);
    },
    draft,
    setEmail: (email) => setDraft((d) => ({ ...d, email })),
    setName: (name) => setDraft((d) => ({ ...d, name })),
    submit: () => addMutation.mutate(),
    isPending: addMutation.isPending,
  };
}
