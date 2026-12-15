"use client";

import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {
  type ConsentDraft,
  consentDraftError,
  EMPTY_CONSENT_DRAFT,
  toConsentDeclaration,
} from "@/audience";
import { ConsentDeclarationFields } from "@/audience/client";
import { useCommerceMutations } from "@/integrations/hooks/use-commerce";
import { commerceErrorText } from "@/integrations/utils/commerce";

/**
 * WooCommerce keeps no marketing consent, so its customers are held, not
 * mailable, until the owner says how they opted in. The same declaration
 * Migrate asks for; saving it releases the hold and resyncs.
 */
export function WooConsentDeclaration() {
  const { declareConsent } = useCommerceMutations("woocommerce");
  const [draft, setDraft] = useState<ConsentDraft>(EMPTY_CONSENT_DRAFT);
  const draftError = consentDraftError(draft);

  const submit = () => {
    if (draftError) return;
    declareConsent.mutate(toConsentDeclaration(draft), {
      onSuccess: () =>
        toast.success("Declaration saved. Customers are syncing again."),
      onError: (e) => toast.error(commerceErrorText(e)),
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        WooCommerce doesn&apos;t record who agreed to marketing email, so these
        customers are held, not mailable, until you say how they opted in.
      </p>
      <ConsentDeclarationFields
        value={draft}
        onChange={setDraft}
        error={draft.source ? draftError : null}
        showRowDateNote={false}
      />
      <Button
        size="sm"
        className="self-start"
        disabled={draftError !== null || declareConsent.isPending}
        onClick={submit}
      >
        {declareConsent.isPending ? "Saving…" : "Save declaration"}
      </Button>
    </div>
  );
}
