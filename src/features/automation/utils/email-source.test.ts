import { describe, expect, it } from "vitest";

import { emailSourceOf, formatKb, pastedHtmlPatch } from "./email-source";

const v = { source: "" as const, templateId: "", body: "" };

describe("emailSourceOf", () => {
  it("prefers the stored source", () => {
    expect(emailSourceOf({ ...v, source: "write", templateId: "t" })).toBe(
      "write"
    );
  });
  it("infers saved from a template, html from a non-blank body, else unset", () => {
    expect(emailSourceOf({ ...v, templateId: "t" })).toBe("saved");
    expect(emailSourceOf({ ...v, body: "<p>x</p>" })).toBe("html");
    expect(emailSourceOf({ ...v, body: "   " })).toBe("");
    expect(emailSourceOf(v)).toBe("");
  });
});

describe("formatKb", () => {
  it("never reports below 1 KB, even for an empty string", () => {
    expect(formatKb("")).toBe("1 KB");
    expect(formatKb("a")).toBe("1 KB");
  });
  it("rounds whole KB and counts bytes, not characters", () => {
    expect(formatKb("a".repeat(2048))).toBe("2 KB");
    expect(formatKb("é".repeat(1024))).toBe("2 KB");
  });
});

describe("pastedHtmlPatch", () => {
  it("replaces any template with the body", () => {
    expect(pastedHtmlPatch("<b/>")).toEqual({
      emailSource: "html",
      body: "<b/>",
      templateId: "",
      templateName: "",
    });
  });
});
