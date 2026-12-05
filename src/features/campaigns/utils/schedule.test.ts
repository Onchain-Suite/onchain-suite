import { describe, expect, it } from "vitest";

import {
  computeScheduleUtcIso,
  formatConfirmDelivery,
  formatScheduleLabel,
} from "./schedule";
import type { CampaignFormData } from "@/campaigns/validations";

const data = (v: Partial<CampaignFormData>) => v as CampaignFormData;

describe("computeScheduleUtcIso", () => {
  const date = new Date(2026, 11, 5);

  it("is undefined unless a complete schedule is set", () => {
    expect(computeScheduleUtcIso(data({ sendOption: "now" }), "UTC")).toBe(
      undefined
    );
    expect(
      computeScheduleUtcIso(data({ sendOption: "schedule" }), "UTC")
    ).toBeUndefined();
    expect(
      computeScheduleUtcIso(
        data({ sendOption: "schedule", scheduleDate: date, scheduleTime: "" }),
        "UTC"
      )
    ).toBeUndefined();
  });

  it("converts wall time in the form zone, falling back to the active one", () => {
    const base = {
      sendOption: "schedule" as const,
      scheduleDate: date,
      scheduleTime: "09:30",
    };
    expect(
      computeScheduleUtcIso(data({ ...base, timezone: "UTC" }), "Asia/Tokyo")
    ).toBe("2026-12-05T09:30:00.000Z");
    expect(
      computeScheduleUtcIso(data({ ...base, timezone: " " }), "Asia/Tokyo")
    ).toBe("2026-12-05T00:30:00.000Z");
  });
});

describe("formatScheduleLabel", () => {
  it("handles now, incomplete and complete schedules", () => {
    expect(formatScheduleLabel({ isScheduled: false, timezone: "UTC" })).toBe(
      "Send now"
    );
    expect(formatScheduleLabel({ isScheduled: true, timezone: "UTC" })).toBe(
      "Schedule (-)"
    );
    const label = formatScheduleLabel({
      isScheduled: true,
      timezone: "UTC",
      scheduleDate: new Date(2026, 11, 5),
      scheduleTime: "09:30",
    });
    expect(label).toBe("Schedule (Sat, Dec 5, 2026, 9:30 AM UTC)");
  });
});

describe("formatConfirmDelivery", () => {
  const when = { scheduleDate: new Date(2026, 11, 5), scheduleTime: "09:30" };

  it("is immediate for wallet channels and send-now", () => {
    expect(
      formatConfirmDelivery({
        isWallet: true,
        isScheduled: true,
        timezone: "UTC",
        ...when,
      })
    ).toBe("Immediately");
    expect(
      formatConfirmDelivery({
        isWallet: false,
        isScheduled: false,
        timezone: "UTC",
      })
    ).toBe("Immediately");
  });

  it("formats a schedule without the year, or says Scheduled", () => {
    expect(
      formatConfirmDelivery({
        isWallet: false,
        isScheduled: true,
        timezone: "UTC",
        ...when,
      })
    ).toBe("Sat, Dec 5, 9:30 AM UTC");
    expect(
      formatConfirmDelivery({
        isWallet: false,
        isScheduled: true,
        timezone: "UTC",
      })
    ).toBe("Scheduled");
  });
});
