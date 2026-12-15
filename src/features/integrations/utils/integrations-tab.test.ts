import { describe, expect, it } from "vitest";

import {
  INTEGRATIONS_TABS,
  legacyTabRedirect,
  tabFromParam,
} from "./integrations-tab";

describe("tabFromParam", () => {
  it("reads every current tab as itself", () => {
    for (const t of INTEGRATIONS_TABS) expect(tabFromParam(t)).toBe(t);
  });

  it("reads the old Apps tab as Sources", () => {
    expect(tabFromParam("apps")).toBe("sources");
    expect(INTEGRATIONS_TABS).not.toContain("apps");
  });

  it("ignores anything else", () => {
    expect(tabFromParam(null)).toBeNull();
    expect(tabFromParam("")).toBeNull();
    expect(tabFromParam("constructor")).toBeNull();
    expect(tabFromParam("emails")).toBeNull();
  });
});

describe("legacyTabRedirect", () => {
  it("rewrites tab=apps to tab=sources and keeps the rest", () => {
    expect(legacyTabRedirect("tab=apps")).toBe("?tab=sources");
    expect(legacyTabRedirect("utm_source=slack&tab=apps")).toBe(
      "?utm_source=slack&tab=sources"
    );
  });

  it("leaves a current tab alone", () => {
    expect(legacyTabRedirect("tab=sources")).toBeNull();
    expect(legacyTabRedirect("tab=migrate&connect=kit")).toBeNull();
    expect(legacyTabRedirect("")).toBeNull();
  });

  it("waits while connect or an OAuth return is still being read", () => {
    expect(legacyTabRedirect("tab=apps&connect=slack")).toBeNull();
    expect(legacyTabRedirect("tab=apps&connected=slack")).toBeNull();
    expect(
      legacyTabRedirect("tab=apps&error=access_denied&connector=canva")
    ).toBeNull();
  });
});
