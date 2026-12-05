import { describe, expect, it } from "vitest";

import {
  importButtonLabel,
  importButtonTitle,
  type ImportReadinessInput,
  importReadySummary,
  isImportDisabled,
} from "./import-readiness";

const ready: ImportReadinessInput = {
  hasFile: true,
  format: "csv",
  selectedListId: "l1",
  selectedChain: "",
  chainRequired: false,
  consentError: null,
  busy: false,
};

describe("isImportDisabled", () => {
  it("is enabled when everything is in place", () => {
    expect(isImportDisabled(ready)).toBe(false);
  });

  it("blocks on each missing prerequisite", () => {
    expect(isImportDisabled({ ...ready, busy: true })).toBe(true);
    expect(isImportDisabled({ ...ready, hasFile: false })).toBe(true);
    expect(isImportDisabled({ ...ready, format: null })).toBe(true);
    expect(isImportDisabled({ ...ready, selectedListId: "" })).toBe(true);
    expect(isImportDisabled({ ...ready, consentError: "x" })).toBe(true);
  });

  it("needs a chain only when one is required", () => {
    expect(isImportDisabled({ ...ready, chainRequired: true })).toBe(true);
    expect(
      isImportDisabled({ ...ready, chainRequired: true, selectedChain: "eth" })
    ).toBe(false);
  });
});

describe("importButtonTitle", () => {
  it("reports the first blocker in order", () => {
    expect(importButtonTitle({ ...ready, selectedListId: "" })).toMatch(/list/);
    expect(importButtonTitle({ ...ready, chainRequired: true })).toMatch(
      /chain/
    );
    expect(importButtonTitle({ ...ready, consentError: "x" })).toMatch(
      /opted in/
    );
    expect(importButtonTitle(ready)).toBeUndefined();
  });
});

describe("importReadySummary", () => {
  it("covers json, mapped, preset-only and default", () => {
    expect(
      importReadySummary({ format: "json", mappedCount: 0, presetLabel: null })
    ).toBe("Ready to import");
    expect(
      importReadySummary({ format: "csv", mappedCount: 3, presetLabel: null })
    ).toBe("Ready to import 3 fields");
    expect(
      importReadySummary({
        format: "csv",
        mappedCount: 3,
        presetLabel: "Mailchimp",
      })
    ).toBe("Ready to import 3 fields (Mailchimp preset fills the rest)");
    expect(
      importReadySummary({
        format: "csv",
        mappedCount: 0,
        presetLabel: "Mailchimp",
      })
    ).toBe("Ready to import with the Mailchimp preset");
    expect(
      importReadySummary({ format: "csv", mappedCount: 0, presetLabel: null })
    ).toMatch(/match your columns/);
  });
});

describe("importButtonLabel", () => {
  it("prefers checking over importing", () => {
    expect(importButtonLabel(true, true)).toBe("Checking…");
    expect(importButtonLabel(false, true)).toBe("Importing...");
    expect(importButtonLabel(false, false)).toBe("Import Data");
  });
});
