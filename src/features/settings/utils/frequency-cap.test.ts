import { describe, expect, it } from "vitest";

import {
  describeFrequencyCap,
  MAX_PER_CONTACT,
  parseLimitInput,
  readFrequencyCap,
  WINDOW_DAYS,
} from "./frequency-cap";

describe("readFrequencyCap", () => {
  it("reads the stored settings", () => {
    expect(
      readFrequencyCap({ enabled: true, maxPerContact: 5, windowDays: 14 })
    ).toEqual({ enabled: true, maxPerContact: 5, windowDays: 14 });
  });

  it("falls back to the backend defaults, off", () => {
    expect(readFrequencyCap(undefined)).toEqual({
      enabled: false,
      maxPerContact: 3,
      windowDays: 7,
    });
    expect(
      readFrequencyCap({ enabled: "yes", maxPerContact: 0, windowDays: 91 })
    ).toEqual({ enabled: false, maxPerContact: 3, windowDays: 7 });
    expect(readFrequencyCap({ maxPerContact: 2.5 }).maxPerContact).toBe(3);
  });
});

describe("parseLimitInput", () => {
  it("takes whole numbers inside the backend's bounds", () => {
    expect(parseLimitInput("3", MAX_PER_CONTACT)).toBe(3);
    expect(parseLimitInput(" 100 ", MAX_PER_CONTACT)).toBe(100);
    expect(parseLimitInput("90", WINDOW_DAYS)).toBe(90);
  });

  it("refuses anything else", () => {
    for (const bad of ["", "0", "101", "2.5", "-1", "abc", "1e2"]) {
      expect(parseLimitInput(bad, MAX_PER_CONTACT)).toBeNull();
    }
    expect(parseLimitInput("91", WINDOW_DAYS)).toBeNull();
  });
});

describe("describeFrequencyCap", () => {
  it("reads at a glance", () => {
    expect(
      describeFrequencyCap({ enabled: true, maxPerContact: 3, windowDays: 7 })
    ).toBe("3 every 7 days");
    expect(
      describeFrequencyCap({ enabled: true, maxPerContact: 1, windowDays: 1 })
    ).toBe("1 every day");
    expect(
      describeFrequencyCap({ enabled: false, maxPerContact: 3, windowDays: 7 })
    ).toBe("Off");
  });
});
