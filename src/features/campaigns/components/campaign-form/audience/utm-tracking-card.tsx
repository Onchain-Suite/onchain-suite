import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { memo, useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { useWatch } from "react-hook-form";

import { Icon } from "@/components/common";
import { Switch } from "@/components/ui/switch";

import { cn } from "@/lib/utils";

import { UtmFieldInput } from "@/campaigns/components/campaign-form/audience/utm-field-input";
import { UTM_FIELDS } from "@/campaigns/constants/audience-step";
import type { CampaignFormData } from "@/campaigns/validations";

interface UtmTrackingCardProps {
  form: UseFormReturn<CampaignFormData>;
}

/** Collapsible UTM tracking settings. */
export const UtmTrackingCard = memo(function UtmTrackingCard({
  form,
}: UtmTrackingCardProps) {
  const [open, setOpen] = useState(false);
  const trackingParameters = useWatch({
    control: form.control,
    name: "trackingParameters",
  });
  return (
    <div className="rounded-xl border border-border bg-card">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between px-4 py-3 text-left"
      >
        <span className="flex items-center gap-2 text-sm font-medium text-foreground">
          UTM tracking
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium",
              trackingParameters
                ? "bg-success/10 text-success"
                : "bg-muted text-muted-foreground"
            )}
          >
            <span
              className={cn(
                "size-1.5 rounded-full",
                trackingParameters ? "bg-success" : "bg-muted-foreground"
              )}
            />
            {trackingParameters ? "On · auto" : "Off"}
          </span>
        </span>
        <Icon
          icon={ArrowDown01Icon}
          className={cn(
            "size-4 text-muted-foreground transition-transform",
            open && "rotate-180"
          )}
        />
      </button>

      {open ? (
        <div className="space-y-4 border-t border-border p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">
              Auto-tag links with UTM parameters (source=onchainsuite,
              medium=email, campaign=id). Fill a field to override.
            </span>
            <Switch
              checked={trackingParameters}
              onCheckedChange={(v) =>
                form.setValue("trackingParameters", v, { shouldDirty: true })
              }
            />
          </div>
          {trackingParameters ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {UTM_FIELDS.map((field) => (
                <UtmFieldInput key={field.name} form={form} field={field} />
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
});
