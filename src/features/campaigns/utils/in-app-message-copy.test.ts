import { describe, expect, it } from "vitest";

import { getCtaUrlError, previewBlurb } from "./in-app-message-copy";

describe("getCtaUrlError", () => {
  it.each([
    `${"java"}script:alert(1)`,
    `  ${"Java"}Script:alert(1)`,
    "data:text/html,x",
    "vbscript:x",
    "file:///etc/passwd",
    "blob:abc",
  ])("rejects %s", (url) => {
    expect(getCtaUrlError(url)).not.toBe("");
  });

  it.each(["", "https://a.com", "/settings", "mailto:a@b.com", "myapp://x"])(
    "allows %j",
    (url) => {
      expect(getCtaUrlError(url)).toBe("");
    }
  );
});

describe("previewBlurb", () => {
  it("describes the mobile SDK requirement for mobile push", () => {
    expect(previewBlurb("mobile-push", "every-time")).toMatch(/mobile SDK/);
  });

  it("reflects the frequency for web placements", () => {
    expect(previewBlurb("modal", "until-dismissed")).toBe(
      "Rendered by the web SDK in your dApp. Shows until dismissed."
    );
  });
});
