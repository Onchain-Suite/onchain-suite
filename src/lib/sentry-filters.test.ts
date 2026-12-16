import { describe, expect, it } from "vitest";

import { SENTRY_ALLOW_URLS, SENTRY_IGNORE_ERRORS } from "./sentry-filters";

const allowed = (url: string) => SENTRY_ALLOW_URLS.some((re) => re.test(url));

describe("SENTRY_ALLOW_URLS", () => {
  it.each([
    "https://app.onchainsuite.com/_next/static/chunks/main-app-5e7a8e828eacbcb4.js",
    "https://www.onchainsuite.com/_next/static/chunks/app/page-1a2b.js",
    "https://acme.onchainsuite.com/_next/static/chunks/7149-4619f587896757df.js",
    "https://onchain-suite-git-staging.vercel.app/_next/static/chunks/a.js",
    "http://localhost:3000/_next/static/chunks/app/layout.js",
  ])("reports errors thrown from our bundle %s", (url) => {
    expect(allowed(url)).toBe(true);
  });

  it.each([
    "<script>",
    "ext:core/01_core.js",
    "<obscura:bootstrap>",
    "chrome-extension://abcdefghijklmnop/content.js",
    "https://www.googletagmanager.com/gtag/js?id=G-XXXX",
    "https://scripts.clarity.ms/0.8.0/clarity.js",
    "https://cdn.databuddy.cc/databuddy.js",
  ])("drops errors thrown from %s", (url) => {
    expect(allowed(url)).toBe(false);
  });
});

describe("SENTRY_IGNORE_ERRORS", () => {
  const ignored = (msg: string) =>
    SENTRY_IGNORE_ERRORS.some((re) => re.test(msg));

  it("drops the injected webview bridge rejection", () => {
    expect(
      ignored(
        "Non-Error promise rejection captured with value: Object Not Found Matching Id:2, MethodName:update, ParamCount:4"
      )
    ).toBe(true);
  });

  it("keeps real errors", () => {
    expect(ignored("TypeError: Cannot read properties of undefined")).toBe(
      false
    );
  });
});
