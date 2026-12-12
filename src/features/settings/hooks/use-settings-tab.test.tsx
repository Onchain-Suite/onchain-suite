import { act, renderHook, waitFor } from "@testing-library/react";
import { withNuqsTestingAdapter } from "nuqs/adapters/testing";
import { describe, expect, it, vi } from "vitest";

import { useSettingsTab } from "./use-settings-tab";

const ALL = new Set([
  "profile",
  "account",
  "team",
  "billing",
  "rewards",
  "privacy",
  "exports",
]);

const setup = (search: string, visible: ReadonlySet<string> = ALL) => {
  const onUrlUpdate = vi.fn();
  const hook = renderHook(() => useSettingsTab(visible), {
    wrapper: withNuqsTestingAdapter({
      searchParams: search,
      hasMemory: true,
      onUrlUpdate,
    }),
  });
  return { ...hook, onUrlUpdate };
};

describe("useSettingsTab", () => {
  it("defaults to Profile when the URL has no tab", () => {
    expect(setup("").result.current.activeTab).toBe("profile");
  });

  it("reads a visible tab from the URL", () => {
    expect(setup("?tab=team").result.current.activeTab).toBe("team");
  });

  it.each(["?tab=nonsense", "?tab=", "?tab=TEAM", "?tab=team,rewards"])(
    "falls back to Profile for a bad URL value %j",
    (search) => {
      expect(setup(search).result.current.activeTab).toBe("profile");
    }
  );

  it("falls back to Profile for a tab this viewer cannot see", () => {
    const visible = new Set(["profile", "team"]);
    expect(setup("?tab=billing", visible).result.current.activeTab).toBe(
      "profile"
    );
  });

  it("selecting a tab updates it and writes ?tab= keeping other params", async () => {
    const { result, onUrlUpdate } = setup("?section=contracts");
    act(() => result.current.selectTab("rewards"));
    expect(result.current.activeTab).toBe("rewards");
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    const [[{ queryString, options }]] = onUrlUpdate.mock.calls;
    expect(queryString).toBe("?section=contracts&tab=rewards");
    expect(options.history).toBe("replace");
  });

  it("writes the default tab too, so the URL shape stays ?tab=profile", async () => {
    const { result, onUrlUpdate } = setup("?tab=team");
    act(() => result.current.selectTab("profile"));
    await waitFor(() =>
      expect(onUrlUpdate.mock.calls.at(-1)?.[0].queryString).toBe(
        "?tab=profile"
      )
    );
  });

  it("ignores an id that is not a settings tab", async () => {
    const { result, onUrlUpdate } = setup("?tab=team");
    act(() => result.current.selectTab("not-a-tab"));
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(onUrlUpdate).not.toHaveBeenCalled();
    expect(result.current.activeTab).toBe("team");
  });
});
