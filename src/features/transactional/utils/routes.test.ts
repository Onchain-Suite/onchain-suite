import { describe, expect, it } from "vitest";

import { capabilityFrom, isShown } from "./capabilities";
import {
  legacyEmailLogRedirect,
  sectionForPath,
  TRANSACTIONAL_ROUTES,
} from "./routes";

describe("sectionForPath", () => {
  it("maps each route, and a template's own page, to its tab", () => {
    expect(sectionForPath("/transactional")).toBe("overview");
    expect(sectionForPath("/transactional/")).toBe("overview");
    expect(sectionForPath("/transactional/logs")).toBe("logs");
    expect(sectionForPath("/transactional/templates")).toBe("templates");
    expect(sectionForPath("/transactional/templates/welcome")).toBe(
      "templates"
    );
    expect(sectionForPath("/transactional/one-time-codes")).toBe("otp");
    expect(sectionForPath("/transactional/settings")).toBe("settings");
    expect(sectionForPath("/transactional/logsx")).toBe("overview");
    expect(sectionForPath(null)).toBe("overview");
  });

  it("encodes a template key in its link", () => {
    expect(TRANSACTIONAL_ROUTES.TEMPLATE("a b")).toBe(
      "/transactional/templates/a%20b"
    );
  });
});

describe("legacyEmailLogRedirect", () => {
  it("sends the old Email logs tab to Logs, and nothing else", () => {
    expect(legacyEmailLogRedirect({ tab: "emails" })).toBe(
      "/transactional/logs"
    );
    expect(legacyEmailLogRedirect({ tab: ["emails", "api"] })).toBe(
      "/transactional/logs"
    );
    expect(legacyEmailLogRedirect({ tab: "api" })).toBeNull();
    expect(legacyEmailLogRedirect({})).toBeNull();
  });
});

describe("capabilityFrom", () => {
  it("hides a part only on a 404", () => {
    expect(capabilityFrom({ ok: true })).toBe("available");
    expect(capabilityFrom({ ok: false, status: 404 })).toBe("missing");
    for (const status of [401, 403, 422, 500, undefined]) {
      expect(capabilityFrom({ ok: false, status })).toBe("available");
    }
  });

  it("shows a part only once it is known to be there", () => {
    expect(isShown("available")).toBe(true);
    expect(isShown("checking")).toBe(false);
    expect(isShown("missing")).toBe(false);
  });
});
