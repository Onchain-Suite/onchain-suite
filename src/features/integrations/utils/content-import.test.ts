import { describe, expect, it } from "vitest";

import type { FigmaFrame } from "../contracts";
import { linkedFrame } from "./content-import";

const frame = (id: string): FigmaFrame => ({
  id,
  name: id,
  page: "Page 1",
  thumbnailUrl: null,
});

describe("linkedFrame", () => {
  const frames = [frame("1:2"), frame("3:4")];

  it("picks the frame the link points at", () => {
    expect(linkedFrame(frames, "3:4")?.id).toBe("3:4");
  });

  it("falls back to the first frame, which the server lists first", () => {
    expect(linkedFrame(frames, "9:9")?.id).toBe("1:2");
  });

  it("picks nothing for a link without a frame", () => {
    expect(linkedFrame(frames, null)).toBeNull();
  });
});
