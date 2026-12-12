import { describe, expect, it } from "vitest";

import { checkFigmaLink } from "./figma-link";

describe("checkFigmaLink", () => {
  it.each([
    "https://www.figma.com/design/AbCdEf1234567890/Launch-email?node-id=1-2",
    "https://www.figma.com/file/AbCdEf1234567890/Launch",
    "https://figma.com/proto/AbCdEf1234567890/Flow",
    "  https://www.figma.com/design/AbCdEf1234567890/x/branch/ZyX987654321  ",
  ])("accepts %s", (link) => {
    const check = checkFigmaLink(link);
    expect(check.ok).toBe(true);
    if (check.ok) expect(check.fileKey).toBe("AbCdEf1234567890");
  });

  it("reads the linked frame as a Figma node id", () => {
    const check = checkFigmaLink(
      "https://www.figma.com/design/AbCdEf1234567890/x?node-id=12-34&t=abc"
    );
    expect(check.ok && check.nodeId).toBe("12:34");
    const bare = checkFigmaLink(
      "https://www.figma.com/design/AbCdEf1234567890/x"
    );
    expect(bare.ok && bare.nodeId).toBeNull();
  });

  it("asks for a link when empty", () => {
    expect(checkFigmaLink("   ")).toEqual({
      ok: false,
      reason: "Paste a link to a Figma file.",
    });
  });

  it.each([
    ["not a url", /isn't a link/],
    ["http://www.figma.com/design/AbCdEf1234567890/x", /isn't a Figma link/],
    [
      "https://www.figma.com.evil.io/design/AbCdEf1234567890",
      /isn't a Figma link/,
    ],
    ["https://www.canva.com/design/AbCdEf1234567890", /isn't a Figma link/],
    ["https://www.figma.com/board/AbCdEf1234567890/Ideas", /FigJam board/],
    ["https://www.figma.com/files/recent", /doesn't point to a file/],
    ["https://www.figma.com/design/short", /doesn't point to a file/],
  ])("rejects %s", (link, reason) => {
    const check = checkFigmaLink(link);
    expect(check.ok).toBe(false);
    if (!check.ok) expect(check.reason).toMatch(reason);
  });
});
