import { describe, expect, it } from "vitest";

import { normalizeImportPresets } from "./import-presets";

// The shape staging returns for `GET /audience/imports/presets` (2026-12-10),
// with the column lists shortened.
const LIVE_PAYLOAD = {
  success: true,
  data: {
    presets: [
      {
        key: "mailchimp",
        label: "Mailchimp",
        mappedColumns: ["Email Address", "First Name", "Last Name", "TAGS"],
      },
      { key: "constant_contact", label: "Constant Contact", mappedColumns: [] },
      { key: "sendgrid", label: "SendGrid", mappedColumns: ["email"] },
      { key: "sparkpost", label: "SparkPost", mappedColumns: ["email"] },
      { key: "postmark", label: "Postmark", mappedColumns: ["Email"] },
      { key: "hubspot", label: "HubSpot", mappedColumns: ["Email"] },
      {
        key: "substack",
        label: "Substack",
        mappedColumns: ["email", "active_subscription", "created_at"],
      },
    ],
  },
};

describe("normalizeImportPresets", () => {
  it("reads the backend's key + mappedColumns shape", () => {
    const presets = normalizeImportPresets(LIVE_PAYLOAD);
    expect(presets.map((p) => p.platform)).toEqual([
      "mailchimp",
      "constant_contact",
      "sendgrid",
      "sparkpost",
      "postmark",
      "hubspot",
      "substack",
    ]);
    expect(presets[0]).toEqual({
      platform: "mailchimp",
      label: "Mailchimp",
      mapping: undefined,
      mappedColumns: ["Email Address", "First Name", "Last Name", "TAGS"],
    });
    expect(presets[6].mappedColumns).toEqual([
      "email",
      "active_subscription",
      "created_at",
    ]);
  });

  it("leaves mappedColumns off when the list is empty or not strings", () => {
    const presets = normalizeImportPresets({
      presets: [
        { key: "a", mappedColumns: [] },
        { key: "b", mappedColumns: [1, null, "  "] },
        { key: "c", mappedColumns: "Email" },
      ],
    });
    expect(presets.map((p) => "mappedColumns" in p)).toEqual([
      false,
      false,
      false,
    ]);
  });

  it("still accepts the older platform / id shapes", () => {
    expect(
      normalizeImportPresets([
        { platform: "mailchimp", name: "Mailchimp" },
        { id: "hubspot", mapping: { Email: "email", Skip: 3 } },
      ])
    ).toEqual([
      { platform: "mailchimp", label: "Mailchimp", mapping: undefined },
      { platform: "hubspot", label: "Hubspot", mapping: { Email: "email" } },
    ]);
  });

  it("prettifies a bare id list and drops unusable rows", () => {
    expect(
      normalizeImportPresets({
        platforms: ["constant_contact", "", 4, { label: "No id" }],
      })
    ).toEqual([{ platform: "constant_contact", label: "Constant Contact" }]);
  });
});
