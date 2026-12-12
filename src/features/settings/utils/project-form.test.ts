import { describe, expect, it } from "vitest";

import {
  chainSelectionLabel,
  projectFormFromSettings,
  projectFormToPatch,
  projectSummary,
  toggleSlug,
} from "./project-form";
import type { ProjectSettingsFormData } from "@/settings/types/project-settings";

const settings = (
  over: Partial<ProjectSettingsFormData> = {}
): ProjectSettingsFormData => ({
  name: "Acme",
  email: "billing@acme.xyz",
  phone: "",
  taxId: "",
  address: "1 Main St",
  timezone: "UTC",
  tokenTicker: "ACME",
  primaryChains: ["eth-mainnet"],
  contractAddresses: [],
  treasuryWallets: [],
  teamWallets: [],
  ...over,
});

const label = (slug: string) => (slug === "eth-mainnet" ? "Ethereum" : slug);

describe("projectFormFromSettings", () => {
  it("copies the editable fields", () => {
    expect(projectFormFromSettings(settings())).toEqual({
      name: "Acme",
      tokenTicker: "ACME",
      email: "billing@acme.xyz",
      address: "1 Main St",
      primaryChains: ["eth-mainnet"],
    });
  });

  it("starts a missing field blank", () => {
    const sparse = {
      ...settings(),
      name: undefined,
      tokenTicker: null,
      email: undefined,
      address: undefined,
      primaryChains: undefined,
    } as unknown as ProjectSettingsFormData;
    expect(projectFormFromSettings(sparse)).toEqual({
      name: "",
      tokenTicker: "",
      email: "",
      address: "",
      primaryChains: [],
    });
  });
});

describe("projectFormToPatch", () => {
  it("trims the text and keeps the chains as picked", () => {
    expect(
      projectFormToPatch({
        name: " Acme ",
        tokenTicker: " ACME",
        email: "a@b.co ",
        address: "  ",
        primaryChains: ["b", "a"],
      })
    ).toEqual({
      name: "Acme",
      tokenTicker: "ACME",
      email: "a@b.co",
      address: "",
      primaryChains: ["b", "a"],
    });
  });
});

describe("toggleSlug", () => {
  it("adds an absent slug at the end and removes a present one", () => {
    expect(toggleSlug(["a"], "b")).toEqual(["a", "b"]);
    expect(toggleSlug(["a", "b"], "a")).toEqual(["b"]);
  });

  it("does not mutate its input", () => {
    const input = ["a"];
    toggleSlug(input, "b");
    expect(input).toEqual(["a"]);
  });
});

describe("chainSelectionLabel", () => {
  it("covers none, one and many", () => {
    expect(chainSelectionLabel([], label)).toBe("Select chains");
    expect(chainSelectionLabel(["eth-mainnet"], label)).toBe("Ethereum");
    expect(chainSelectionLabel(["a", "b", "c"], label)).toBe(
      "3 chains selected"
    );
  });
});

describe("projectSummary", () => {
  it("is all unknown without settings", () => {
    expect(projectSummary(undefined, label)).toEqual({
      name: undefined,
      tokenTicker: undefined,
      primaryChains: undefined,
      email: undefined,
      address: undefined,
    });
  });

  it("labels and joins the chains, and reads none as unknown", () => {
    expect(
      projectSummary(settings({ primaryChains: ["eth-mainnet", "x"] }), label)
        .primaryChains
    ).toBe("Ethereum, x");
    expect(
      projectSummary(settings({ primaryChains: [] }), label).primaryChains
    ).toBeUndefined();
  });

  // Changed on purpose (was: "keeps an empty string as is rather than calling
  // it unknown", which expected ""): blank text is unknown, so "-".
  it.each(["", "   "])("reads blank text %j as unknown", (blank) => {
    const summary = projectSummary(
      settings({
        name: blank,
        tokenTicker: blank,
        email: blank,
        address: blank,
      }),
      label
    );
    expect(summary.name).toBeUndefined();
    expect(summary.tokenTicker).toBeUndefined();
    expect(summary.email).toBeUndefined();
    expect(summary.address).toBeUndefined();
  });

  it("reads null as unknown", () => {
    const nulled = settings({
      email: null,
    } as unknown as Partial<ProjectSettingsFormData>);
    expect(projectSummary(nulled, label).email).toBeUndefined();
  });
});
