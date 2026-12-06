import { useMutation } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import { EMPTY_SUBMISSION } from "../constants/sms-registration";
import {
  patchSection,
  toSubmissionBody,
  withRegion,
  withSample,
  withSampleAdded,
} from "../utils/sms-registration-form";
import { problems } from "../utils/sms-registration-validation";
import type { SmsA2pStatus, SmsA2pSubmission } from "@/integrations";
import { connectionsService } from "@/integrations";

interface UseSmsRegistrationFormArgs {
  organizationId: string | null;
  onSubmitted: (s: SmsA2pStatus) => void;
  onClose: () => void;
}

/** Form state, validation and the submit mutation for the registration dialog. */
export function useSmsRegistrationForm({
  organizationId,
  onSubmitted,
  onClose,
}: UseSmsRegistrationFormArgs) {
  const [form, setForm] = useState<SmsA2pSubmission>(EMPTY_SUBMISSION);
  const [shown, setShown] = useState<string[]>([]);

  const setBusiness = useCallback(
    (patch: Partial<SmsA2pSubmission["business"]>) =>
      setForm((f) => patchSection(f, "business", patch)),
    []
  );
  const setRepresentative = useCallback(
    (patch: Partial<SmsA2pSubmission["representative"]>) =>
      setForm((f) => patchSection(f, "representative", patch)),
    []
  );
  const setAddress = useCallback(
    (patch: Partial<SmsA2pSubmission["address"]>) =>
      setForm((f) => patchSection(f, "address", patch)),
    []
  );
  const setCampaign = useCallback(
    (patch: Partial<SmsA2pSubmission["campaign"]>) =>
      setForm((f) => patchSection(f, "campaign", patch)),
    []
  );

  const setEmail = useCallback(
    (email: string) => setForm((f) => ({ ...f, email })),
    []
  );
  const setBrandType = useCallback(
    (brandType: SmsA2pSubmission["brandType"]) =>
      setForm((f) => ({ ...f, brandType })),
    []
  );
  const toggleRegion = useCallback(
    (region: string, on: boolean) => setForm((f) => withRegion(f, region, on)),
    []
  );
  const setSample = useCallback(
    (index: number, value: string) =>
      setForm((f) => withSample(f, index, value)),
    []
  );
  const addSample = useCallback(() => setForm((f) => withSampleAdded(f)), []);

  const submit = useMutation({
    mutationFn: () =>
      connectionsService.smsA2pSubmit(
        toSubmissionBody(form),
        organizationId ?? undefined
      ),
    onSuccess: (s) => {
      setForm(EMPTY_SUBMISSION);
      setShown([]);
      onSubmitted(s);
      toast.success("Submitted for review");
      onClose();
    },
    onError: (e) =>
      toast.error(e instanceof Error ? e.message : "Couldn't submit."),
  });

  const onSubmit = useStableCallback(() => {
    const p = problems(form);
    setShown(p);
    if (p.length === 0) submit.mutate();
  });

  return {
    form,
    shown,
    busy: submit.isPending,
    onSubmit,
    setBusiness,
    setRepresentative,
    setAddress,
    setCampaign,
    setEmail,
    setBrandType,
    toggleRegion,
    setSample,
    addSample,
  };
}
