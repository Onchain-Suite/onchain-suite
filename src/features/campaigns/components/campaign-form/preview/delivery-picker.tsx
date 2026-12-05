"use client";

import { Clock01Icon, SentIcon } from "@hugeicons/core-free-icons";
import type { UseFormReturn } from "react-hook-form";

import { hugeicon } from "@/components/common";

import { cn } from "@/lib/utils";

import { InlineSchedule } from "@/campaigns/components/campaign-form/inline-schedule";
import type { CampaignFormData } from "@/campaigns/validations";

const ClockIcon = hugeicon(Clock01Icon, "ClockIcon");
const PaperAirplaneIcon = hugeicon(SentIcon, "PaperAirplaneIcon");

interface DeliveryPickerProps {
  form: UseFormReturn<CampaignFormData>;
  isScheduled: boolean;
  isWallet: boolean;
  scheduleLabel: string;
  /** Channel named in "<channel> always sends immediately." */
  immediateChannel: string;
}

/** Delivery timing as selectable cards (non-email channels always send now). */
export function DeliveryPicker({
  form,
  isScheduled,
  isWallet,
  scheduleLabel,
  immediateChannel,
}: DeliveryPickerProps) {
  return (
    <div>
      <div className="text-sm font-medium text-foreground">Delivery</div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() =>
            form.setValue("sendOption", "now", { shouldDirty: true })
          }
          className={cn(
            "flex items-start gap-3 rounded-2xl border p-4 text-left transition-all duration-200",
            !isScheduled
              ? "border-primary bg-primary/5 ring-1 ring-primary/20"
              : "border-border bg-card hover:border-primary/40"
          )}
        >
          <PaperAirplaneIcon
            aria-hidden="true"
            className={cn(
              "mt-0.5 h-5 w-5 shrink-0",
              !isScheduled ? "text-primary" : "text-muted-foreground"
            )}
          />
          <span className="min-w-0">
            <span className="block text-sm font-medium text-foreground">
              Send now
            </span>
            <span className="block text-xs text-muted-foreground">
              Delivery starts immediately.
            </span>
          </span>
        </button>

        {!isWallet ? (
          <button
            type="button"
            onClick={() =>
              form.setValue("sendOption", "schedule", {
                shouldDirty: true,
              })
            }
            className={cn(
              "flex items-start gap-3 rounded-2xl border p-4 text-left transition-all duration-200",
              isScheduled
                ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                : "border-border bg-card hover:border-primary/40"
            )}
          >
            <ClockIcon
              aria-hidden="true"
              className={cn(
                "mt-0.5 h-5 w-5 shrink-0",
                isScheduled ? "text-primary" : "text-muted-foreground"
              )}
            />
            <span className="min-w-0">
              <span className="block text-sm font-medium text-foreground">
                Schedule for later
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {isScheduled ? scheduleLabel : "Pick a date & time."}
              </span>
            </span>
          </button>
        ) : (
          <div className="flex items-start gap-3 rounded-2xl border border-dashed border-border bg-muted/30 p-4">
            <ClockIcon
              aria-hidden="true"
              className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground"
            />
            <span className="text-xs text-muted-foreground">
              {immediateChannel} always sends immediately.
            </span>
          </div>
        )}
      </div>
      {!isWallet && isScheduled ? <InlineSchedule form={form} /> : null}
    </div>
  );
}
