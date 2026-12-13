import { describe, expect, it } from "vitest";

import {
  buildFrequencyCapUpdate,
  EMPTY_FREQUENCY_CAP_DRAFT,
  readFrequencyCapForm,
  seedFrequencyCapDraft,
} from "./frequency-cap-form";
import type { FrequencyCapSettings } from "@/settings/contracts";

const saved: FrequencyCapSettings = {
  enabled: true,
  maxPerContact: 3,
  windowDays: 7,
};

describe("frequency cap form", () => {
  it("starts off with the fallback numbers", () => {
    expect(EMPTY_FREQUENCY_CAP_DRAFT).toEqual({
      enabled: false,
      maxText: "3",
      daysText: "7",
    });
  });

  it("seeds the text boxes from the saved limit", () => {
    expect(seedFrequencyCapDraft({ ...saved, maxPerContact: 10 })).toEqual({
      enabled: true,
      maxText: "10",
      daysText: "7",
    });
  });

  it("is valid and clean when the draft matches what is saved", () => {
    expect(readFrequencyCapForm(seedFrequencyCapDraft(saved), saved)).toEqual({
      maxPerContact: 3,
      windowDays: 7,
      isValid: true,
      isDirty: false,
    });
  });

  it("is dirty when the switch or either number differs", () => {
    const draft = seedFrequencyCapDraft(saved);
    expect(
      readFrequencyCapForm({ ...draft, enabled: false }, saved).isDirty
    ).toBe(true);
    expect(
      readFrequencyCapForm({ ...draft, maxText: "4" }, saved).isDirty
    ).toBe(true);
    expect(
      readFrequencyCapForm({ ...draft, daysText: "8" }, saved).isDirty
    ).toBe(true);
  });

  it("treats the bounds as valid and one past them as invalid", () => {
    const base = seedFrequencyCapDraft(saved);
    const at = (maxText: string, daysText: string) =>
      readFrequencyCapForm({ ...base, maxText, daysText }, saved).isValid;
    expect(at("1", "1")).toBe(true);
    expect(at("100", "90")).toBe(true);
    expect(at("0", "7")).toBe(false);
    expect(at("101", "7")).toBe(false);
    expect(at("3", "0")).toBe(false);
    expect(at("3", "91")).toBe(false);
  });

  it("flags empty, fractional and junk boxes as null", () => {
    const base = seedFrequencyCapDraft(saved);
    const form = readFrequencyCapForm(
      { ...base, maxText: "", daysText: "2.5" },
      saved
    );
    expect(form.maxPerContact).toBeNull();
    expect(form.windowDays).toBeNull();
    expect(form.isValid).toBe(false);
    // null differs from the saved number, so the form is dirty (but unsavable).
    expect(form.isDirty).toBe(true);
  });

  it("is never dirty without saved settings (loading, or an older backend)", () => {
    const draft = { enabled: true, maxText: "9", daysText: "9" };
    expect(readFrequencyCapForm(draft, undefined).isDirty).toBe(false);
    expect(readFrequencyCapForm(draft, null).isDirty).toBe(false);
  });

  it("builds the update body, leaving out invalid numbers", () => {
    expect(
      buildFrequencyCapUpdate(true, { maxPerContact: 5, windowDays: 30 })
    ).toEqual({ enabled: true, maxPerContact: 5, windowDays: 30 });
    expect(
      buildFrequencyCapUpdate(false, { maxPerContact: null, windowDays: null })
    ).toEqual({ enabled: false });
    expect(
      buildFrequencyCapUpdate(true, { maxPerContact: null, windowDays: 7 })
    ).toEqual({ enabled: true, windowDays: 7 });
  });
});
