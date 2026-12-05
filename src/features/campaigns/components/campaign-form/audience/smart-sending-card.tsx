import Link from "next/link";
import { memo } from "react";
import type { UseFormReturn } from "react-hook-form";
import { useWatch } from "react-hook-form";

import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

import { PRIVATE_ROUTES } from "@/config/app-routes";

import {
  SMART_SENDING_WINDOW_MAX_HOURS,
  SMART_SENDING_WINDOW_MIN_HOURS,
} from "@/campaigns/constants/audience-step";
import type { CampaignFormData } from "@/campaigns/validations";

const ACCOUNT_SETTINGS_HREF = `${PRIVATE_ROUTES.SETTINGS}?tab=account`;

interface SmartSendingCardProps {
  form: UseFormReturn<CampaignFormData>;
  /** The org's suppression window in hours, when known. */
  smartSendingWindow: number | null;
}

export const SmartSendingCard = memo(function SmartSendingCard({
  form,
  smartSendingWindow,
}: SmartSendingCardProps) {
  const smartSending = useWatch({
    control: form.control,
    name: "smartSending",
  });
  const windowOverrideDraft = useWatch({
    control: form.control,
    name: "smartSendingWindowHours",
  });
  return (
    <div className="flex items-start justify-between gap-4 rounded-xl border border-border bg-card p-4">
      <div>
        <p className="text-sm font-medium text-foreground">Smart sending</p>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Skip anyone who already heard from you in the last{" "}
          {smartSendingWindow !== null
            ? `${smartSendingWindow} hours`
            : "window"}
          .
        </p>
        {smartSending ? (
          <div className="mt-3 flex items-center gap-2">
            <Input
              type="number"
              min={SMART_SENDING_WINDOW_MIN_HOURS}
              max={SMART_SENDING_WINDOW_MAX_HOURS}
              step={1}
              value={windowOverrideDraft ?? ""}
              onChange={(e) =>
                form.setValue("smartSendingWindowHours", e.target.value, {
                  shouldDirty: true,
                })
              }
              placeholder={
                smartSendingWindow !== null ? String(smartSendingWindow) : "10"
              }
              className="h-9 w-24 rounded-lg"
            />
            <span className="text-xs text-muted-foreground">
              hours override - blank uses the{" "}
              <Link
                href={ACCOUNT_SETTINGS_HREF}
                className="text-link hover:underline"
              >
                org setting
              </Link>
            </span>
          </div>
        ) : null}
      </div>
      <Switch
        checked={smartSending}
        onCheckedChange={(v) =>
          form.setValue("smartSending", v, { shouldDirty: true })
        }
      />
    </div>
  );
});
