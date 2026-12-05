import { act, renderHook } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { describe, expect, it } from "vitest";

import type { SendConfirmDetail } from "@/components/common/send-confirm-dialog";

import { useSendConfirmDetails } from "./use-send-confirm-details";
import type { ChannelFlags } from "@/campaigns/types/campaign-form";
import type { CampaignFormData } from "@/campaigns/validations";

const EMAIL: ChannelFlags = {
  isPush: false,
  isTelegram: false,
  isDiscord: false,
  isWhatsapp: false,
  isSms: false,
  isX: false,
  isFarcaster: false,
  isWallet: false,
};

const delivery = (details: SendConfirmDetail[]) =>
  String(details.find((d) => d.label === "Delivery")?.value ?? "");

describe("useSendConfirmDetails", () => {
  it("shows the schedule as edited, never a stale send time", () => {
    const { result } = renderHook(() => {
      const form = useForm<CampaignFormData>({
        defaultValues: {
          campaignName: "Launch",
          sendOption: "schedule",
          scheduleDate: new Date(2027, 0, 4),
          scheduleTime: "09:00",
        } as CampaignFormData,
      });
      return { form, confirm: useSendConfirmDetails(form, EMAIL, 10, "UTC") };
    });

    expect(delivery(result.current.confirm.details)).toContain("9:00");

    // Editing only the time (the bug: estimate/channel/name unchanged).
    act(() => result.current.form.setValue("scheduleTime", "15:30"));

    expect(delivery(result.current.confirm.details)).toContain("3:30");
  });
});
