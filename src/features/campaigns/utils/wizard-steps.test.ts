import { describe, expect, it } from "vitest";

import { fieldsForStep } from "./wizard-steps";
import { campaignChannels, campaignFormSchema } from "@/campaigns/validations";

/** A campaign with every message field blank: the composer's starting point. */
const blank = {
  campaignName: "Launch",
  campaignType: "smart-sending",
  selectedAudiences: ["seg_1"],
  sendOption: "now",
  emailSubject: "",
};

/** Delivery variants that switch which fields a channel requires. */
const VARIANTS: Record<string, Record<string, unknown>[]> = {
  telegram: [{}, { telegramDelivery: "channel" }],
  discord: [{}, { discordMention: "role" }, { discordDelivery: "dm" }],
  x: [{}, { xDelivery: "dm" }],
  farcaster: [{}, { farcasterDelivery: "notification" }],
};

/** Fields validated on other steps (audience on 1, schedule on 3). */
const OTHER_STEPS = new Set([
  "selectedAudiences",
  "scheduleDate",
  "scheduleTime",
]);

const flagged = (input: Record<string, unknown>): string[] => {
  const result = campaignFormSchema.safeParse(input);
  if (result.success) return [];
  return result.error.issues
    .map((issue) => String(issue.path[0]))
    .filter((path) => !OTHER_STEPS.has(path));
};

describe("fieldsForStep", () => {
  it.each(campaignChannels)(
    "step 2 covers every message field the schema can flag for %s",
    (channel) => {
      const step2 = new Set<string>(fieldsForStep(2, channel));
      for (const variant of VARIANTS[channel] ?? [{}]) {
        for (const path of flagged({ ...blank, channel, ...variant })) {
          expect(step2, `${channel} ${JSON.stringify(variant)}`).toContain(
            path
          );
        }
      }
    }
  );

  it("does not ask non-email channels for email sender fields", () => {
    for (const channel of ["discord", "x", "farcaster"] as const) {
      expect(fieldsForStep(2, channel)).not.toContain("senderEmail");
      expect(fieldsForStep(2, channel)).not.toContain("emailSubject");
    }
  });

  it("validates the audience on step 1 and nothing extra on step 3", () => {
    expect(fieldsForStep(1, "email")).toEqual(["selectedAudiences"]);
    expect(fieldsForStep(3, "email")).toEqual([]);
  });
});
