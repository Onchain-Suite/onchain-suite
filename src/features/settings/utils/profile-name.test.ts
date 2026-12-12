import { describe, expect, it } from "vitest";

import { validateProfileName } from "./profile-name";
import { PROFILE_NAME_ERROR } from "@/settings/constants/profile-details";

describe("validateProfileName", () => {
  it.each([
    ["both", "Ada", "Lovelace"],
    ["only a first name", "Ada", ""],
    ["only a last name", "", "Lovelace"],
    ["a first name and a blank last name", "Ada", "   "],
  ])("accepts %s", (_n, firstName, lastName) => {
    expect(validateProfileName({ firstName, lastName })).toBeUndefined();
  });

  it.each([
    ["both empty", "", ""],
    ["both whitespace", "  ", "\t "],
    ["empty and whitespace", "", "  "],
  ])("rejects %s", (_n, firstName, lastName) => {
    expect(validateProfileName({ firstName, lastName })).toBe(
      PROFILE_NAME_ERROR
    );
  });
});
