import { describe, expect, it } from "vitest";

import {
  canMakeDefault,
  canRecheck,
  isRenameUnchanged,
  senderStatusLabel,
  senderStatusTone,
} from "./sender-identity-view";
import type { SenderIdentity } from "@/settings/contracts";

const sender = (over: Partial<SenderIdentity> = {}): SenderIdentity => ({
  id: "s1",
  email: "s1@acme.xyz",
  name: "Sender",
  domain: "acme.xyz",
  dkim: true,
  spf: true,
  status: "verified",
  isDefault: false,
  ...over,
});

describe("senderStatusTone and label", () => {
  it("maps each status", () => {
    expect(senderStatusTone("verified")).toBe("success");
    expect(senderStatusTone("failed")).toBe("danger");
    expect(senderStatusTone("pending")).toBe("pending");
  });

  it("capitalises the label", () => {
    expect(senderStatusLabel("verified")).toBe("Verified");
    expect(senderStatusLabel("pending")).toBe("Pending");
  });
});

describe("canMakeDefault", () => {
  it("needs a verified sender that is not already the default", () => {
    expect(canMakeDefault(sender())).toBe(true);
    expect(canMakeDefault(sender({ isDefault: true }))).toBe(false);
    expect(canMakeDefault(sender({ status: "pending" }))).toBe(false);
    expect(canMakeDefault(sender({ status: "failed" }))).toBe(false);
  });
});

describe("canRecheck", () => {
  it("is for every sender that has not verified", () => {
    expect(canRecheck(sender())).toBe(false);
    expect(canRecheck(sender({ status: "pending" }))).toBe(true);
    expect(canRecheck(sender({ status: "failed" }))).toBe(true);
  });
});

describe("isRenameUnchanged", () => {
  it("ignores surrounding whitespace", () => {
    expect(isRenameUnchanged("  Sender ", "Sender")).toBe(true);
  });

  it("treats a missing current name as empty", () => {
    expect(isRenameUnchanged("", undefined)).toBe(true);
    expect(isRenameUnchanged("", null)).toBe(true);
    expect(isRenameUnchanged("New", undefined)).toBe(false);
  });

  it("is case sensitive", () => {
    expect(isRenameUnchanged("sender", "Sender")).toBe(false);
  });
});
