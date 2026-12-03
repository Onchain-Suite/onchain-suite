import { describe, expect, it } from "vitest";

import {
  draftErrors,
  type DraftFields,
  hasUnpublishedChanges,
  isValidAlias,
  previewVariables,
  suggestAlias,
  syncVariables,
  templateErrorCopy,
  toUpdateInput,
  undeclaredVariables,
  usedVariables,
} from "./templates";

const DRAFT: DraftFields = {
  name: "Welcome",
  alias: "welcome",
  subject: "Welcome to {{ brand }}",
  html: "<p>Hi {{ name | title }}</p>",
  text: "Hi {{ name }}",
  variables: [{ name: "name", required: true, default: null }],
};

describe("aliases", () => {
  it("accepts the API's alphabet and length", () => {
    expect(isValidAlias("order_receipt-v2")).toBe(true);
    expect(isValidAlias("a".repeat(64))).toBe(true);
    expect(isValidAlias("a".repeat(65))).toBe(false);
    expect(isValidAlias("Welcome")).toBe(false);
    expect(isValidAlias("")).toBe(false);
    expect(isValidAlias("has space")).toBe(false);
  });

  it("suggests a valid alias from any name", () => {
    expect(suggestAlias("Welcome email (v2)")).toBe("welcome-email-v2");
    expect(suggestAlias("  Café  receipt ")).toBe("cafe-receipt");
    expect(suggestAlias("---")).toBe("");
    const long = suggestAlias("x ".repeat(80));
    expect(long.length).toBeLessThanOrEqual(64);
    expect(isValidAlias(long)).toBe(true);
  });
});

describe("usedVariables", () => {
  it("finds every root variable once, in order, with filters and paths", () => {
    expect(
      usedVariables({
        subject: "{{ brand }} order {{order.id}}",
        html: "<p>{{ name|title }} {{ total | default:'0' }} {{ brand }}</p>",
        text: null,
      })
    ).toEqual(["brand", "order", "name", "total"]);
  });

  it("ignores logic tags and text that only looks like braces", () => {
    expect(
      usedVariables({
        subject: "{% if vip %}Hi{% endif %}",
        html: "{ not } {{ }} {{ 9lives }}",
        text: "",
      })
    ).toEqual([]);
  });
});

describe("syncVariables / undeclaredVariables", () => {
  it("adds used-but-undeclared names as optional, keeping what was declared", () => {
    const declared = [{ name: "name", required: true, default: "x" }];
    expect(syncVariables(declared, ["name", "brand"])).toEqual([
      { name: "name", required: true, default: "x" },
      { name: "brand", required: false, default: null },
    ]);
    expect(undeclaredVariables(declared, ["name", "brand"])).toEqual(["brand"]);
  });

  it("returns the same array when nothing is missing", () => {
    const declared = [{ name: "name", required: false, default: null }];
    expect(syncVariables(declared, ["name"])).toBe(declared);
  });
});

describe("draftErrors", () => {
  it("is empty for a good draft", () => {
    expect(draftErrors(DRAFT)).toEqual({});
  });

  it("names each problem by field", () => {
    const errors = draftErrors({
      ...DRAFT,
      name: " ",
      alias: "Bad Alias",
      subject: "",
      html: " ",
      text: null,
      variables: [{ name: "1x", required: false, default: null }],
    });
    expect(Object.keys(errors).sort()).toEqual([
      "alias",
      "body",
      "name",
      "subject",
      "variables",
    ]);
  });

  it("refuses a variable listed twice", () => {
    const v = { name: "a", required: false, default: null };
    expect(draftErrors({ ...DRAFT, variables: [v, v] }).variables).toMatch(
      /once/
    );
  });

  it("allows an empty alias (it is optional)", () => {
    expect(draftErrors({ ...DRAFT, alias: "" }).alias).toBeUndefined();
  });
});

describe("toUpdateInput", () => {
  it("sends the draft in the API's shape, without blank defaults", () => {
    expect(
      toUpdateInput({
        ...DRAFT,
        name: " Welcome ",
        html: null,
        variables: [
          { name: "name", required: true, default: null },
          { name: "brand", required: false, default: "Acme" },
          { name: "x", required: false, default: "" },
        ],
      })
    ).toEqual({
      name: "Welcome",
      alias: "welcome",
      subject: "Welcome to {{ brand }}",
      html: "",
      text: "Hi {{ name }}",
      variables: [
        { name: "name", required: true },
        { name: "brand", required: false, default: "Acme" },
        { name: "x", required: false },
      ],
    });
  });

  it("leaves the alias out when it is blank", () => {
    expect(toUpdateInput({ ...DRAFT, alias: "" })).not.toHaveProperty("alias");
  });
});

describe("hasUnpublishedChanges", () => {
  it("is true before any version", () => {
    expect(hasUnpublishedChanges(DRAFT, null)).toBe(true);
  });

  it("compares content, treating null and empty as the same", () => {
    const latest = { ...DRAFT, html: DRAFT.html, text: DRAFT.text };
    expect(hasUnpublishedChanges(DRAFT, latest)).toBe(false);
    expect(
      hasUnpublishedChanges({ ...DRAFT, text: null }, { ...latest, text: "" })
    ).toBe(false);
    expect(hasUnpublishedChanges({ ...DRAFT, subject: "x" }, latest)).toBe(
      true
    );
    expect(
      hasUnpublishedChanges(
        {
          ...DRAFT,
          variables: [{ name: "name", required: false, default: null }],
        },
        latest
      )
    ).toBe(true);
  });
});

describe("previewVariables", () => {
  it("drops blanks so defaults apply, in a stable key order", () => {
    expect(previewVariables({ b: "2", a: "1", c: "" })).toEqual({
      a: "1",
      b: "2",
    });
    expect(Object.keys(previewVariables({ b: "2", a: "1" }))).toEqual([
      "a",
      "b",
    ]);
  });
});

describe("templateErrorCopy", () => {
  it("chooses copy by code, then status", () => {
    expect(templateErrorCopy({ code: "TEMPLATE_NOT_FOUND" }).title).toMatch(
      /not found/
    );
    expect(templateErrorCopy({ status: 409 }).title).toMatch(/alias/);
    expect(
      templateErrorCopy({
        status: 422,
        code: "VALIDATION_FAILED",
        details: { field: "alias" },
        message: "Bad",
      }).body
    ).toBe("The alias isn't valid. Bad");
    expect(templateErrorCopy({ status: 403 }).title).toBe("No access");
    expect(templateErrorCopy(null).title).toBe("Something went wrong");
  });
});
