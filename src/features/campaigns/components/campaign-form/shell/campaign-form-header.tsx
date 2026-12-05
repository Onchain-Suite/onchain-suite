"use client";

import {
  ArrowLeft01Icon,
  Edit02Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import Link from "next/link";
import { memo, useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { useWatch } from "react-hook-form";

import { hugeicon } from "@/components/common";

import { PRIVATE_ROUTES } from "@/config/app-routes";

import { useCampaignName } from "@/campaigns/hooks/use-campaign-name";
import type { CampaignFormData } from "@/campaigns/validations";

const ArrowLeftIcon = hugeicon(ArrowLeft01Icon, "ArrowLeftIcon");
const CheckIcon = hugeicon(Tick02Icon, "CheckIcon");
const PencilIcon = hugeicon(Edit02Icon, "PencilIcon");

interface CampaignFormHeaderProps {
  form: UseFormReturn<CampaignFormData>;
  campaignId: string | undefined;
}

/** Campaigns link · editable name · saved status + Save & exit. */
export const CampaignFormHeader = memo(function CampaignFormHeader({
  form,
  campaignId,
}: CampaignFormHeaderProps) {
  const [isEditingName, setIsEditingName] = useState(false);
  const campaignName = useWatch({
    control: form.control,
    name: "campaignName",
  });
  const persistCampaignName = useCampaignName(form, campaignId);

  return (
    <div className="bg-background">
      <div className="container mx-auto flex items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8 max-w-[1600px]">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href={PRIVATE_ROUTES.CAMPAIGNS}
            className="flex shrink-0 items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeftIcon aria-hidden="true" className="size-4" />
            Campaigns
          </Link>
          <span className="text-border" aria-hidden="true">
            |
          </span>
          {isEditingName ? (
            <input
              autoFocus
              value={campaignName ?? ""}
              onChange={(e) =>
                form.setValue("campaignName", e.target.value, {
                  shouldDirty: true,
                })
              }
              onBlur={() => {
                setIsEditingName(false);
                persistCampaignName();
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  setIsEditingName(false);
                  persistCampaignName();
                } else if (e.key === "Escape") {
                  setIsEditingName(false);
                }
              }}
              aria-label="Campaign name"
              className="min-w-0 flex-1 border-b border-primary bg-transparent text-lg font-semibold text-foreground outline-none"
            />
          ) : (
            <button
              type="button"
              onClick={() => setIsEditingName(true)}
              className="group flex min-w-0 items-center gap-2"
            >
              <span className="truncate text-lg font-semibold text-foreground">
                {campaignName || "Untitled campaign"}
              </span>
              <PencilIcon
                aria-hidden="true"
                className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground"
              />
            </button>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-4">
          {campaignId ? (
            <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <CheckIcon aria-hidden="true" className="size-4 text-primary" />
              Draft saved
            </span>
          ) : null}
          <Link
            href={PRIVATE_ROUTES.CAMPAIGNS}
            className="text-sm font-medium text-foreground transition-colors hover:text-link"
          >
            Save &amp; exit
          </Link>
        </div>
      </div>
    </div>
  );
});
