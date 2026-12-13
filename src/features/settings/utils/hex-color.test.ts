import { describe, expect, it } from "vitest";

import { normalizeHexColor } from "./hex-color";

describe("normalizeHexColor", () => {
  it.each([
    ["#ff6828", "#FF6828"],
    ["FF6828", "#FF6828"],
    ["#FF6828", "#FF6828"],
    ["#abc", "#AABBCC"],
    ["abc", "#AABBCC"],
    ["#0a9", "#00AA99"],
    ["  #10b981 ", "#10B981"],
    ["\t10b981\n", "#10B981"],
  ])("normalises %j to %s", (raw, expected) => {
    expect(normalizeHexColor(raw)).toBe(expected);
  });

  it.each([
    ["empty", ""],
    ["only whitespace", "   "],
    ["only a hash", "#"],
    ["1 digit", "#a"],
    ["2 digits", "#ab"],
    ["4 digits", "#abcd"],
    ["5 digits", "#abcde"],
    ["7 digits", "#abcdef0"],
    ["8 digits (alpha)", "#abcdef12"],
    ["non-hex characters", "#ggg"],
    ["non-hex 6 characters", "#12345z"],
    ["words", "not a color"],
    ["a double hash", "##abc"],
    ["inner whitespace", "#ab cdef"],
    ["a named colour", "red"],
  ])("rejects %s", (_name, raw) => {
    expect(normalizeHexColor(raw)).toBeNull();
  });
});
