import { describe, expect, it } from "vitest";

import { toGoogleSheetsConfig } from "./google-sheets.service";

describe("toGoogleSheetsConfig", () => {
  it("keeps the service-account email when configured", () => {
    expect(
      toGoogleSheetsConfig({
        configured: true,
        serviceAccountEmail: " sheets@p.iam.gserviceaccount.com ",
      })
    ).toEqual({
      configured: true,
      serviceAccountEmail: "sheets@p.iam.gserviceaccount.com",
    });
  });

  it("reads as not configured without an email or on an odd body", () => {
    expect(
      toGoogleSheetsConfig({ configured: false, serviceAccountEmail: null })
    ).toEqual({ configured: false, serviceAccountEmail: null });
    expect(toGoogleSheetsConfig({ configured: true })).toEqual({
      configured: false,
      serviceAccountEmail: null,
    });
    expect(toGoogleSheetsConfig("nope").configured).toBe(false);
  });
});
