import { describe, expect, it } from "vitest";

import { getProfileCardView } from "./profile-card-view";

describe("getProfileCardView", () => {
  it("shows loading first, even while editing or errored", () => {
    expect(
      getProfileCardView({ isPending: true, isError: true, isEditing: true })
    ).toBe("loading");
  });

  it("shows the error before the editor", () => {
    expect(
      getProfileCardView({ isPending: false, isError: true, isEditing: true })
    ).toBe("error");
  });

  it("shows the editor only when editing and loaded", () => {
    expect(
      getProfileCardView({ isPending: false, isError: false, isEditing: true })
    ).toBe("editing");
    expect(
      getProfileCardView({ isPending: false, isError: false, isEditing: false })
    ).toBe("summary");
  });
});
