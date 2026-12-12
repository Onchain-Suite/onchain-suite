import { describe, expect, it } from "vitest";

import { safeRedirectPath } from "./safe-redirect";
import { signinUrlFor } from "./signin-redirect";

const backFrom = (url: string) =>
  safeRedirectPath(
    new URL(url, "https://app.example").searchParams.get("redirectTo")
  );

describe("signinUrlFor", () => {
  it("keeps the whole deep link, query included", () => {
    const url = signinUrlFor("/integrations?tab=apps&connect=slack");
    expect(url).toBe(
      "/auth/signin?redirectTo=%2Fintegrations%3Ftab%3Dapps%26connect%3Dslack"
    );
  });

  it("round-trips: what sign-in reads back is the page that was asked for", () => {
    for (const path of [
      "/integrations?connect=hubspot",
      "/integrations?tab=migrate&connect=kit",
      "/campaigns/c1/edit?step=message",
    ]) {
      expect(backFrom(signinUrlFor(path))).toBe(path);
    }
  });

  it("falls back to the dashboard when there is nothing safe to return to", () => {
    for (const bad of [
      null,
      undefined,
      "",
      "//evil.example",
      "/\\evil.example",
      "https://evil.example",
    ]) {
      expect(signinUrlFor(bad)).toBe("/auth/signin?redirectTo=%2Fdashboard");
    }
  });
});
