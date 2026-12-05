import { describe, expect, it } from "vitest";

import {
  buildEmailStepValues,
  buildSenderPatch,
  buildTemplatePatch,
  senderEmailOf,
} from "./email-step";
import type { EmailTemplateOption } from "@/automation/types";

const template: EmailTemplateOption = {
  id: "t1",
  name: "Welcome",
  subject: "Hello",
  category: "Template",
  previewText: "Preview",
  body: "<p>hi</p>",
};

describe("senderEmailOf", () => {
  it("prefers senderEmail and reads the legacy from alias", () => {
    expect(senderEmailOf({ senderEmail: "a@x.com", from: "b@x.com" })).toBe(
      "a@x.com"
    );
    expect(senderEmailOf({ from: "b@x.com" })).toBe("b@x.com");
    expect(senderEmailOf({})).toBe("");
  });
});

describe("buildEmailStepValues", () => {
  it("falls back to the template's name", () => {
    const values = buildEmailStepValues({ templateId: "t1" }, template);
    expect(values.templateName).toBe("Welcome");
    expect(values.source).toBe("");
  });

  it("keeps the stored template name over the fetched one", () => {
    expect(
      buildEmailStepValues({ templateName: "Mine" }, template).templateName
    ).toBe("Mine");
  });
});

describe("buildTemplatePatch", () => {
  it("keeps a written subject and fills an empty one", () => {
    expect(
      buildTemplatePatch({ subject: "Mine" }, template, "t1").subject
    ).toBe("Mine");
    expect(buildTemplatePatch({}, template, "t1")).toMatchObject({
      emailSource: "saved",
      templateId: "t1",
      subject: "Hello",
      previewText: "Preview",
    });
  });
});

describe("buildSenderPatch", () => {
  it("mirrors onto from only when the node carries it", () => {
    expect(buildSenderPatch({}, " a@x.com ")).toEqual({
      senderEmail: "a@x.com",
    });
    expect(buildSenderPatch({ from: "old@x.com" }, "a@x.com")).toEqual({
      senderEmail: "a@x.com",
      from: "a@x.com",
    });
  });

  it("clears with undefined on an empty value", () => {
    expect(buildSenderPatch({}, "  ")).toEqual({ senderEmail: undefined });
  });
});
