import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { AddressSection } from "./address-section";
import { BusinessSection } from "./business-section";
import { CampaignSection } from "./campaign-section";
import { RepresentativeSection } from "./representative-section";
import { useSmsRegistrationForm } from "@/channels/hooks/use-sms-registration-form";
import type { SmsA2pStatus } from "@/integrations";

interface RegistrationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organizationId: string | null;
  onSubmitted: (s: SmsA2pStatus) => void;
}

export function RegistrationDialog({
  open,
  onOpenChange,
  organizationId,
  onSubmitted,
}: RegistrationDialogProps) {
  const f = useSmsRegistrationForm({
    organizationId,
    onSubmitted,
    onClose: () => onOpenChange(false),
  });
  const { form, busy } = f;

  return (
    <Dialog open={open} onOpenChange={busy ? undefined : onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Register for US texting</DialogTitle>
          <DialogDescription>
            Use your legal business details exactly as they appear on your tax
            records. Mismatches are the most common reason for rejection.
          </DialogDescription>
        </DialogHeader>

        <BusinessSection
          business={form.business}
          email={form.email}
          onBusinessChange={f.setBusiness}
          onEmailChange={f.setEmail}
          onToggleRegion={f.toggleRegion}
        />
        <RepresentativeSection
          representative={form.representative}
          onChange={f.setRepresentative}
        />
        <AddressSection address={form.address} onChange={f.setAddress} />
        <CampaignSection
          campaign={form.campaign}
          brandType={form.brandType}
          onCampaignChange={f.setCampaign}
          onBrandTypeChange={f.setBrandType}
          onSampleChange={f.setSample}
          onAddSample={f.addSample}
        />

        {f.shown.length > 0 ? (
          <ul
            role="alert"
            className="space-y-0.5 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive"
          >
            {f.shown.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        ) : null}

        <DialogFooter>
          <Button
            variant="ghost"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button disabled={busy} onClick={f.onSubmit}>
            {busy ? "Submitting..." : "Submit for review"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
