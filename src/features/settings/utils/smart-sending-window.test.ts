import { describe, expect, it } from "vitest";

import {
  describeSmartSendingWindow,
  formatHours,
  isSmartSendingDirty,
  parseSmartSendingWindow,
  showSmartSendingWindowError,
} from "./smart-sending-window";
import type { SmartSendingSettings } from "@/settings/smart-sending.service";

const saved: SmartSendingSettings = {
  windowHours: 10,
  enabledByDefault: false,
  isCustomWindow: false,
  defaultWindowHours: 10,
};

describe("formatHours / describeSmartSendingWindow", () => {
  it("formats hours", () => {
    expect(formatHours(10)).toBe("10h");
  });

  it("marks the platform default and leaves a custom window bare", () => {
    expect(describeSmartSendingWindow(saved)).toBe("10h (default)");
    expect(
      describeSmartSendingWindow({
        ...saved,
        windowHours: 24,
        isCustomWindow: true,
      })
    ).toBe("24h");
  });
});

describe("parseSmartSendingWindow", () => {
  it("accepts whole numbers inside the bounds, edges included", () => {
    expect(parseSmartSendingWindow("1")).toEqual({ hours: 1, isValid: true });
    expect(parseSmartSendingWindow("168")).toEqual({
      hours: 168,
      isValid: true,
    });
  });

  it("rejects out of range, fractional, empty and junk input", () => {
    expect(parseSmartSendingWindow("0").isValid).toBe(false);
    expect(parseSmartSendingWindow("169").isValid).toBe(false);
    expect(parseSmartSendingWindow("2.5").isValid).toBe(false);
    expect(parseSmartSendingWindow("-3").isValid).toBe(false);
    expect(parseSmartSendingWindow("abc").isValid).toBe(false);
    expect(parseSmartSendingWindow("")).toEqual({ hours: 0, isValid: false });
    expect(Number.isNaN(parseSmartSendingWindow("abc").hours)).toBe(true);
  });

  it("tolerates surrounding whitespace the way Number() does", () => {
    expect(parseSmartSendingWindow(" 12 ")).toEqual({
      hours: 12,
      isValid: true,
    });
  });
});

describe("isSmartSendingDirty", () => {
  it("is never dirty before the settings load", () => {
    expect(
      isSmartSendingDirty({
        settings: undefined,
        hours: 0,
        enabledByDefault: true,
      })
    ).toBe(false);
  });

  it("is clean when the form matches", () => {
    expect(
      isSmartSendingDirty({
        settings: saved,
        hours: 10,
        enabledByDefault: false,
      })
    ).toBe(false);
  });

  it("is dirty when either field differs, and for an unparseable window", () => {
    expect(
      isSmartSendingDirty({
        settings: saved,
        hours: 11,
        enabledByDefault: false,
      })
    ).toBe(true);
    expect(
      isSmartSendingDirty({
        settings: saved,
        hours: 10,
        enabledByDefault: true,
      })
    ).toBe(true);
    expect(
      isSmartSendingDirty({
        settings: saved,
        hours: Number.NaN,
        enabledByDefault: false,
      })
    ).toBe(true);
  });
});

describe("showSmartSendingWindowError", () => {
  it("stays quiet for a valid value", () => {
    expect(showSmartSendingWindowError(true)).toBe(false);
  });

  // Changed on purpose (was: quiet for an empty or blank box): a blank box is
  // invalid and now says so.
  it("shows for any invalid box, a blank one included", () => {
    expect(showSmartSendingWindowError(false)).toBe(true);
    expect(parseSmartSendingWindow("").isValid).toBe(false);
    expect(parseSmartSendingWindow("   ").isValid).toBe(false);
  });
});
