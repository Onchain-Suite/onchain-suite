import { describe, expect, it } from "vitest";

import {
  previewHeadline,
  previewReach,
  previewState,
  type PreviewStateInput,
} from "./segment-preview-text";

const base: PreviewStateInput = {
  hasRules: true,
  complete: true,
  unsupported: false,
  failed: false,
  pending: false,
  issueCount: 0,
  hasResult: true,
};

describe("previewHeadline / previewReach", () => {
  it("formats counts with separators and plurals", () => {
    const result = { count: 1840, reachable: { email: 1702, push: 655 } };
    expect(previewHeadline(result)).toBe("1,840 contacts match");
    expect(previewReach(result)).toBe("1,702 reachable by email, 655 by push");
    expect(
      previewHeadline({ count: 1, reachable: { email: 0, push: 0 } })
    ).toBe("1 contact matches");
  });
});

describe("previewState", () => {
  it("hides on an older backend before anything else", () => {
    expect(previewState({ ...base, unsupported: true, hasRules: false })).toBe(
      "hidden"
    );
  });

  it("walks empty, incomplete, invalid, failed, ready, counting in order", () => {
    expect(previewState({ ...base, hasRules: false })).toBe("empty");
    expect(previewState({ ...base, complete: false })).toBe("incomplete");
    expect(previewState({ ...base, issueCount: 2 })).toBe("invalid");
    expect(previewState({ ...base, failed: true })).toBe("failed");
    expect(previewState(base)).toBe("ready");
    expect(previewState({ ...base, hasResult: false, pending: true })).toBe(
      "counting"
    );
  });

  it("keeps showing the last count while a newer one loads", () => {
    expect(previewState({ ...base, pending: true })).toBe("ready");
  });
});
