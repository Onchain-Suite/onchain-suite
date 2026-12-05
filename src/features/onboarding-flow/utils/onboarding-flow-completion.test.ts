import { describe, expect, it } from "vitest";

import { EMPTY_PROFILE, type ProjectProfile } from "../constants/guided";
import { FLOW_VERSION } from "../constants/onboarding-flow";
import {
  buildFinalData,
  cookieString,
  durationCookies,
  formatDuration,
  isOnboardedUser,
  selectedOrgCookie,
  wizardTotalSeconds,
} from "./onboarding-flow-completion";
import { WEB3_SECTOR_OPTIONS } from "./sector";

const PROFILE: ProjectProfile = {
  ...EMPTY_PROFILE,
  name: "Acme",
  sector: WEB3_SECTOR_OPTIONS[0].label,
  start: "chain",
};

describe("formatDuration", () => {
  it("shows seconds only under a minute", () => {
    expect(formatDuration(45)).toBe("45s");
    expect(formatDuration(0)).toBe("0s");
  });
  it("shows minutes and seconds past a minute", () => {
    expect(formatDuration(125)).toBe("2m 5s");
    expect(formatDuration(60)).toBe("1m 0s");
  });
  it("treats negative, NaN and infinite input as zero", () => {
    expect(formatDuration(-10)).toBe("0s");
    expect(formatDuration(Number.NaN)).toBe("0s");
    expect(formatDuration(Number.POSITIVE_INFINITY)).toBe("0s");
  });
});

describe("wizardTotalSeconds", () => {
  it("measures from the stored clock", () => {
    expect(wizardTotalSeconds("1000", 66_000)).toBe(65);
  });
  it("reads a missing clock as zero elapsed", () => {
    expect(wizardTotalSeconds(null, 5000)).toBe(0);
    expect(wizardTotalSeconds("", 5000)).toBe(0);
  });
  it("reads a garbled clock as zero elapsed", () => {
    expect(wizardTotalSeconds("abc", 5000)).toBe(0);
  });
  it("never goes negative for a clock in the future", () => {
    expect(wizardTotalSeconds("9000", 1000)).toBe(0);
  });
});

describe("cookies", () => {
  it("encodes the value and sets a year-long lax cookie", () => {
    expect(cookieString("a", "b c")).toBe(
      "a=b%20c; Path=/; Max-Age=31536000; SameSite=Lax"
    );
  });
  it("skips the org cookie without a usable id", () => {
    expect(selectedOrgCookie(undefined)).toBeNull();
    expect(selectedOrgCookie(null)).toBeNull();
    expect(selectedOrgCookie("")).toBeNull();
    expect(selectedOrgCookie(42)).toBeNull();
  });
  it("encodes the org id", () => {
    expect(selectedOrgCookie("org/1")).toContain(
      "onchain.selectedOrgId=org%2F1;"
    );
  });
  it("writes the seconds and the formatted duration", () => {
    const [seconds, formatted] = durationCookies(125);
    expect(seconds).toContain("onchain.onboarding_duration_seconds=125;");
    expect(formatted).toContain(
      "onchain.onboarding_duration_formatted=2m%205s;"
    );
  });
});

describe("isOnboardedUser", () => {
  it("is true only for a literal true", () => {
    expect(isOnboardedUser({ onboardingCompleted: true })).toBe(true);
  });
  it("is false for missing, falsy or stringly flags", () => {
    expect(isOnboardedUser(undefined)).toBe(false);
    expect(isOnboardedUser(null)).toBe(false);
    expect(isOnboardedUser({})).toBe(false);
    expect(isOnboardedUser({ onboardingCompleted: false })).toBe(false);
    expect(isOnboardedUser({ onboardingCompleted: "true" })).toBe(false);
    expect(isOnboardedUser({ onboardingCompleted: 1 })).toBe(false);
  });
  it("does not require an email: a wallet-only user is judged on the flag", () => {
    expect(isOnboardedUser({ onboardingCompleted: true, email: "" })).toBe(
      true
    );
  });
});

describe("buildFinalData", () => {
  const base = {
    formData: {},
    stepData: {},
    profile: PROFILE,
    role: "builder" as const,
    handoffInvited: false,
    contracts: [],
  };

  it("stamps the flow version, role and sector group", () => {
    const data = buildFinalData(base);
    expect(data).toMatchObject({
      flowVersion: FLOW_VERSION,
      role: "builder",
      sector: WEB3_SECTOR_OPTIONS[0].label,
      handoffInvited: false,
    });
    expect(data.sectorType).toBe("web3");
  });
  it("omits contracts and reports no contract address when none given", () => {
    const data = buildFinalData(base);
    expect(data.hasContractAddress).toBe(false);
    expect("contracts" in data).toBe(false);
  });
  it("flags a typed address even when nothing resolved to a contract", () => {
    const data = buildFinalData({
      ...base,
      profile: { ...PROFILE, contract: " 0xabc " },
    });
    expect(data.hasContractAddress).toBe(true);
  });
  it("includes resolved contracts", () => {
    const contracts = [{ address: "0xabc", chain: "eth-mainnet" }];
    const data = buildFinalData({ ...base, contracts });
    expect(data.hasContractAddress).toBe(true);
    expect(data.contracts).toEqual(contracts);
  });
  it("lets step data override form data but the profile sector wins", () => {
    const data = buildFinalData({
      ...base,
      formData: { selectedPlan: "free", sector: "stale" },
      stepData: { selectedPlan: "pro" },
    });
    expect(data.selectedPlan).toBe("pro");
    expect(data.sector).toBe(WEB3_SECTOR_OPTIONS[0].label);
  });
  it("marks an unset sector as unset, never guessing", () => {
    const data = buildFinalData({
      ...base,
      profile: { ...PROFILE, sector: "" },
    });
    expect(data.sectorType).toBe("unset");
  });
  it("completes with no email anywhere in the payload", () => {
    const data = buildFinalData(base);
    expect(Object.keys(data)).not.toContain("email");
  });
});
