import { describe, expect, it } from "vitest";

import { buildRenderRequest, extractMissingFields } from "./preview-render";
import type { CampaignFormData } from "@/campaigns/validations";

describe("buildRenderRequest", () => {
  it("omits blank fields and gates reply-to on the toggle", () => {
    const values = {
      emailSubject: " Hi ",
      previewText: "  ",
      senderName: "",
      senderEmail: "a@b.co",
      useReplyTo: false,
      replyToEmail: "r@b.co",
    } as CampaignFormData;
    expect(buildRenderRequest(values)).toEqual({
      subject: "Hi",
      previewText: undefined,
      senderName: undefined,
      senderEmail: "a@b.co",
      replyToEmail: undefined,
    });
    expect(
      buildRenderRequest({ ...values, useReplyTo: true }).replyToEmail
    ).toBe("r@b.co");
  });
});

describe("extractMissingFields", () => {
  it("reads from the root or the data envelope, keeping non-empty strings", () => {
    expect(extractMissingFields({ missingFields: ["a", "", 3] })).toEqual([
      "a",
    ]);
    expect(extractMissingFields({ data: { missingFields: ["b"] } })).toEqual([
      "b",
    ]);
    expect(extractMissingFields(null)).toEqual([]);
  });
});
