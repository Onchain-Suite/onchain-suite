import { memo } from "react";
import type { Control } from "react-hook-form";
import { useWatch } from "react-hook-form";

import { cn } from "@/lib/utils";

import { WatchedSelectField } from "@/campaigns/components/campaign-form/in-app/watched-select-field";
import {
  DELIVERY_NOTE,
  DELIVERY_OPTIONS,
  EXPIRES_OPTIONS,
  IN_APP_DEFAULTS,
  MAX_PER_SESSION_OPTIONS,
} from "@/campaigns/constants/in-app-message";
import type { InAppFieldSetter } from "@/campaigns/types/in-app-message";
import type { CampaignFormData } from "@/campaigns/validations";

interface DeliverySectionProps {
  control: Control<CampaignFormData>;
  onSet: InAppFieldSetter;
}

/** Delivery mode, plus the queue limits that only apply to queued delivery. */
export const DeliverySection = memo(function DeliverySection({
  control,
  onSet,
}: DeliverySectionProps) {
  const delivery =
    useWatch({ control, name: "pushDelivery" }) ?? IN_APP_DEFAULTS.delivery;

  return (
    <>
      <div>
        <p className="mb-2 text-sm font-medium text-foreground">Delivery</p>
        <div className="space-y-3">
          {DELIVERY_OPTIONS.map((opt) => {
            const active = delivery === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => onSet("pushDelivery", opt.key)}
                className={cn(
                  "flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors",
                  active
                    ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                    : "border-border bg-card hover:border-primary/40"
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                    active ? "border-primary" : "border-border"
                  )}
                >
                  {active ? (
                    <span className="h-2 w-2 rounded-full bg-primary" />
                  ) : null}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-foreground">
                    {opt.title}
                  </span>
                  <span className="block text-xs leading-relaxed text-muted-foreground">
                    {opt.desc}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Only queued (wait-for-connect) delivery has a lifespan/cap;
          "only right now" fires once. */}
      {delivery === "wait-for-connect" ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <WatchedSelectField
            control={control}
            name="pushExpiresDays"
            label="Expires after"
            options={EXPIRES_OPTIONS}
            onSet={onSet}
            hint="Stale messages shouldn't greet a wallet months later."
          />
          <WatchedSelectField
            control={control}
            name="pushMaxPerSession"
            label="Max per session"
            options={MAX_PER_SESSION_OPTIONS}
            onSet={onSet}
            hint="Stops several campaigns stacking on one visit."
          />
        </div>
      ) : null}

      <p className="text-xs leading-relaxed text-muted-foreground">
        {DELIVERY_NOTE[delivery]}
      </p>
    </>
  );
});
