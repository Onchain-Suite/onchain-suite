import { describe, expect, it } from "vitest";

import {
  buildStepGroups,
  buildSvmMap,
  buildTriggerGroups,
  buildTriggerKindOptions,
  type MenuCatalogItem,
  parseCatalogEntries,
} from "./builder-menus";
import type { CatalogEntry } from "@/automation/utils/builder-catalog";

const item = (type: string): MenuCatalogItem => ({
  type,
  label: type,
  description: `${type} desc`,
  icon: null,
});

describe("parseCatalogEntries", () => {
  it("keeps well-formed rows and an svm block only when sent", () => {
    const out = parseCatalogEntries([
      {
        type: "swap_completed",
        label: "Swap",
        svm: { supported: false, reason: "no" },
      },
      { type: "email_opened", label: "Opened", description: "d" },
      { label: "no type" },
      null,
    ]);
    expect(out).toHaveLength(2);
    expect(out[0].svm).toEqual({ supported: false, reason: "no" });
    expect("svm" in out[1]).toBe(false);
  });

  it("returns nothing for a non-list payload", () => {
    expect(parseCatalogEntries(null)).toEqual([]);
  });
});

describe("buildSvmMap", () => {
  it("maps only triggers that carry svm", () => {
    const entries: CatalogEntry[] = [
      {
        type: "a",
        label: "A",
        description: "",
        svm: { supported: false, reason: "r" },
      },
      { type: "b", label: "B", description: "" },
    ];
    expect([...buildSvmMap(entries).keys()]).toEqual(["a"]);
  });
});

describe("buildStepGroups", () => {
  it("lists the common steps first and omits an empty group", () => {
    const groups = buildStepGroups([item("webhook"), item("send_email")]);
    expect(groups.map((g) => g.label)).toEqual(["Most used", "More"]);
    expect(groups[0].items[0].id).toBe("send_email");
    expect(buildStepGroups([item("send_email")]).map((g) => g.label)).toEqual([
      "Most used",
    ]);
  });
});

describe("buildTriggerGroups", () => {
  it("greys out a preset with no Solana program once the flow is on Solana", () => {
    const svm = new Map([
      ["swap_completed", { supported: false as const, reason: "No program" }],
    ]);
    const groups = buildTriggerGroups(
      [item("swap_completed"), item("email_opened")],
      svm,
      "solana-mainnet"
    );
    const onchain = groups.find((g) => g.label === "On-chain");
    expect(onchain?.items[0].disabledReason).toBe("No program");
    const offchain = groups.find((g) => g.label === "Off-chain");
    expect(offchain?.items[0].disabledReason).toBeUndefined();
  });

  it("does not disable anything off Solana", () => {
    const svm = new Map([
      ["swap_completed", { supported: false as const, reason: "No program" }],
    ]);
    const groups = buildTriggerGroups([item("swap_completed")], svm, "base");
    expect(groups[0].items[0].disabledReason).toBeUndefined();
  });
});

describe("buildTriggerKindOptions", () => {
  it("flattens the groups with the group name as hint", () => {
    const groups = buildTriggerGroups(
      [item("email_opened")],
      new Map(),
      undefined
    );
    expect(buildTriggerKindOptions(groups)).toEqual([
      { value: "email_opened", label: "email_opened", hint: "Off-chain" },
    ]);
  });
});
