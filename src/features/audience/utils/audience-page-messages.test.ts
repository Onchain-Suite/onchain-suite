import { describe, expect, it } from "vitest";

import {
  describeDeleteAllError,
  describeListDeleted,
} from "./audience-page-messages";

describe("describeDeleteAllError", () => {
  it("flags a count mismatch", () => {
    const r = describeDeleteAllError(new Error("CONTACT_COUNT_MISMATCH"));
    expect(r.countMismatch).toBe(true);
    expect(r.message).toMatch(/count just changed/);
  });

  it("maps permission, missing endpoint and unknown failures", () => {
    expect(describeDeleteAllError(new Error("403 Forbidden")).message).toMatch(
      /owners and admins/
    );
    expect(describeDeleteAllError(new Error("404")).message).toMatch(
      /isn't available/
    );
    expect(describeDeleteAllError("boom")).toEqual({
      countMismatch: false,
      message: "We couldn't delete the contacts. Please try again.",
    });
  });
});

describe("describeListDeleted", () => {
  it("reports removed contacts first, pluralized", () => {
    expect(describeListDeleted({ contactsDeleted: 1 })).toBe(
      "List deleted. 1 contact removed from your audience."
    );
    expect(describeListDeleted({ contactsDeleted: 1200 })).toBe(
      "List deleted. 1,200 contacts removed from your audience."
    );
  });

  it("falls back to kept, then to the generic line", () => {
    expect(describeListDeleted({ contactsDeleted: 0, contactsKept: 3 })).toBe(
      "List deleted. 3 contacts kept in your audience."
    );
    expect(describeListDeleted(undefined)).toBe(
      "List deleted. Your contacts were kept."
    );
  });
});
