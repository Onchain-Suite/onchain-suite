import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { HoldoutCard } from "./holdout-card";
import { campaignKeys } from "@/campaigns";
import {
  type HoldoutPolicy,
  holdoutQueries,
  holdoutService,
} from "@/settings/holdout.service";

const role = vi.hoisted(() => ({ value: "OWNER" as string | null }));
vi.mock("@/hooks/client/use-my-org-role", () => ({
  useMyOrgRole: () => ({ role: role.value, loading: false }),
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

const policy = (over: Partial<HoldoutPolicy> = {}): HoldoutPolicy => ({
  campaignPct: 10,
  globalPct: 5,
  globalEnabled: true,
  rotatedAt: "2026-03-04T12:00:00.000Z",
  singleCampaignFloor: 10_000,
  ...over,
});

const getSettings = vi.spyOn(holdoutService, "getSettings");
const updateSettings = vi.spyOn(holdoutService, "updateSettings");

function renderCard() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const invalidate = vi.spyOn(client, "invalidateQueries");
  const setData = vi.spyOn(client, "setQueryData");
  render(
    <QueryClientProvider client={client}>
      <HoldoutCard />
    </QueryClientProvider>
  );
  return { client, invalidate, setData };
}

const campaignInput = () =>
  screen.getByLabelText("Per-campaign control group") as HTMLInputElement;
const globalInput = () =>
  screen.getByLabelText("Global control percentage") as HTMLInputElement;
const globalSwitch = () =>
  screen.getByRole("switch", { name: "Programme-wide global control" });
const saveButton = () => screen.getByRole("button", { name: "Save changes" });

const loaded = async (over: Partial<HoldoutPolicy> = {}) => {
  getSettings.mockResolvedValue(policy(over));
  const handles = renderCard();
  await screen.findByLabelText("Per-campaign control group");
  return handles;
};

const settingsKey = holdoutQueries.settings().queryKey;

beforeEach(() => {
  vi.clearAllMocks();
  role.value = "OWNER";
});

describe("HoldoutCard loading and data", () => {
  it("shows the heading but no form or badge while loading", () => {
    getSettings.mockReturnValue(new Promise(() => undefined));
    renderCard();

    expect(screen.getByText("Holdout & lift")).toBeInTheDocument();
    expect(screen.queryByLabelText("Per-campaign control group")).toBeNull();
    expect(screen.queryByText(/per campaign/)).toBeNull();
    expect(screen.queryByText("Couldn't load the holdout policy.")).toBeNull();
  });

  it("shows the saved policy", async () => {
    await loaded();

    expect(screen.getByText("10% per campaign")).toBeInTheDocument();
    expect(campaignInput().value).toBe("10");
    expect(globalSwitch()).toBeChecked();
    expect(globalInput().value).toBe("5");
    expect(screen.getByText(/10,000 eligible contacts/)).toBeInTheDocument();
    expect(screen.getByText(/Last rotated .+ 2026/)).toBeInTheDocument();
  });

  it("formats the contact floor from the policy", async () => {
    await loaded({ singleCampaignFloor: 2_500 });

    expect(screen.getByText(/2,500 eligible contacts/)).toBeInTheDocument();
  });

  it("says Off when no per-campaign share is held and the global control is off", async () => {
    await loaded({ campaignPct: 0, globalEnabled: false, globalPct: 0 });

    expect(screen.getByText("Off")).toBeInTheDocument();
    expect(screen.queryByText(/per campaign/)).toBeNull();
    expect(campaignInput().value).toBe("0");
    expect(screen.queryByLabelText("Global control percentage")).toBeNull();
    expect(globalSwitch()).not.toBeChecked();
  });

  it("keeps a real 0 per campaign when the global control is on", async () => {
    await loaded({ campaignPct: 0, globalEnabled: true });

    expect(screen.getByText("0% per campaign")).toBeInTheDocument();
    expect(screen.queryByText("Off")).toBeNull();
  });

  it("says Never rotated when the seed has no rotation date", async () => {
    await loaded({ rotatedAt: "1970-01-01T00:00:00.000Z" });

    expect(screen.getByText("Never rotated")).toBeInTheDocument();
    expect(screen.queryByText(/Last rotated/)).toBeNull();
  });

  it("says Never rotated for a date it cannot read", async () => {
    await loaded({ rotatedAt: "not-a-date" });

    expect(screen.getByText("Never rotated")).toBeInTheDocument();
  });

  it("shows a load error with Retry, and Retry reads the policy again", async () => {
    getSettings.mockRejectedValueOnce(new Error("503"));
    getSettings.mockResolvedValue(policy({ campaignPct: 25 }));
    renderCard();

    expect(
      await screen.findByText("Couldn't load the holdout policy.")
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Per-campaign control group")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    await waitFor(() => expect(campaignInput().value).toBe("25"));
    expect(getSettings).toHaveBeenCalledTimes(2);
  });
});

describe("HoldoutCard permissions", () => {
  it.each(["VIEWER", "EDITOR", null])(
    "is read only for role %s",
    async (value) => {
      role.value = value;
      await loaded();

      expect(campaignInput()).toBeDisabled();
      expect(globalInput()).toBeDisabled();
      expect(globalSwitch()).toBeDisabled();
      expect(screen.queryByRole("button", { name: "Rotate seed" })).toBeNull();
      expect(screen.queryByRole("button", { name: "Save changes" })).toBeNull();
      expect(
        screen.getByText(
          "Only owners and admins can change the holdout policy."
        )
      ).toBeInTheDocument();
      // The values are still readable.
      expect(campaignInput().value).toBe("10");
      expect(screen.queryByText(/Last rotated/)).toBeNull();
    }
  );

  it("hides the suggested-value shortcuts from a read-only role", async () => {
    role.value = "VIEWER";
    await loaded({ campaignPct: 0, globalPct: 0 });

    expect(screen.queryByRole("button", { name: /suggested/ })).toBeNull();
  });

  it.each(["OWNER", "ADMIN"])(
    "lets %s edit, rotate and save",
    async (value) => {
      role.value = value;
      await loaded();

      expect(campaignInput()).toBeEnabled();
      expect(globalSwitch()).toBeEnabled();
      expect(screen.getByRole("button", { name: "Rotate seed" })).toBeEnabled();
      expect(saveButton()).toBeInTheDocument();
      expect(
        screen.queryByText(
          "Only owners and admins can change the holdout policy."
        )
      ).toBeNull();
    }
  );
});

describe("HoldoutCard editing", () => {
  it("keeps Save disabled until something changes, and again once it is put back", async () => {
    await loaded();
    expect(saveButton()).toBeDisabled();

    fireEvent.change(campaignInput(), { target: { value: "20" } });
    expect(saveButton()).toBeEnabled();

    fireEvent.change(campaignInput(), { target: { value: "10" } });
    expect(saveButton()).toBeDisabled();
  });

  it("offers a suggested value for a zero per-campaign share and fills it in", async () => {
    await loaded({ campaignPct: 0, globalEnabled: false, globalPct: 0 });

    fireEvent.click(screen.getByRole("button", { name: "Use 10% suggested" }));

    expect(campaignInput().value).toBe("10");
    expect(
      screen.queryByRole("button", { name: "Use 10% suggested" })
    ).toBeNull();
    expect(saveButton()).toBeEnabled();
  });

  it("offers a suggested value for a zero global share and fills it in", async () => {
    await loaded({ globalPct: 0 });

    fireEvent.click(screen.getByRole("button", { name: "Use 5% suggested" }));

    expect(globalInput().value).toBe("5");
  });

  it("shows the global percentage only while the global control is on", async () => {
    await loaded();
    expect(globalInput()).toBeInTheDocument();

    fireEvent.click(globalSwitch());

    expect(screen.queryByLabelText("Global control percentage")).toBeNull();
    expect(saveButton()).toBeEnabled();
  });

  it.each(["150", "-1", "abc"])(
    "blocks Save and says so for a per-campaign value of %s",
    async (bad) => {
      await loaded();

      fireEvent.change(campaignInput(), { target: { value: bad } });

      // type=number drops text that is not a number, so "abc" reads as empty.
      if (bad === "abc") {
        expect(campaignInput().value).toBe("");
        return;
      }
      expect(
        screen.getByText("Enter a number between 0 and 100.")
      ).toBeInTheDocument();
      expect(saveButton()).toBeDisabled();
      expect(updateSettings).not.toHaveBeenCalled();
    }
  );

  it("blocks Save for an out-of-range global value", async () => {
    await loaded();

    fireEvent.change(globalInput(), { target: { value: "101" } });

    expect(
      screen.getByText("Enter a number between 0 and 100.")
    ).toBeInTheDocument();
    expect(saveButton()).toBeDisabled();
  });

  it("accepts the 0 and 100 boundaries", async () => {
    await loaded();

    fireEvent.change(campaignInput(), { target: { value: "100" } });
    expect(saveButton()).toBeEnabled();
    fireEvent.change(campaignInput(), { target: { value: "0" } });
    expect(saveButton()).toBeEnabled();
    expect(screen.queryByText("Enter a number between 0 and 100.")).toBeNull();
  });

  // Changed on purpose (was: "saves an emptied per-campaign field as 0"): a
  // blank field is not a typed 0, so it blocks Save and shows the error.
  it("blocks Save and says so for an emptied per-campaign field", async () => {
    await loaded();

    fireEvent.change(campaignInput(), { target: { value: "" } });

    expect(
      screen.getByText("Enter a number between 0 and 100.")
    ).toBeInTheDocument();
    expect(saveButton()).toBeDisabled();
    expect(updateSettings).not.toHaveBeenCalled();
  });

  it("blocks Save for an emptied global field", async () => {
    await loaded();

    fireEvent.change(globalInput(), { target: { value: "" } });

    expect(
      screen.getByText("Enter a number between 0 and 100.")
    ).toBeInTheDocument();
    expect(saveButton()).toBeDisabled();
  });

  it("does not block Save on a blank global field once the global control is off", async () => {
    updateSettings.mockResolvedValue(policy({ globalEnabled: false }));
    await loaded();

    fireEvent.change(globalInput(), { target: { value: "" } });
    fireEvent.click(globalSwitch());

    expect(screen.queryByText("Enter a number between 0 and 100.")).toBeNull();
    fireEvent.click(saveButton());
    await waitFor(() => {
      expect(updateSettings).toHaveBeenCalledWith({
        campaignPct: 10,
        globalPct: undefined,
        globalEnabled: false,
      });
    });
  });

  it("still saves a typed 0 as 0", async () => {
    updateSettings.mockResolvedValue(policy({ campaignPct: 0 }));
    await loaded();

    fireEvent.change(campaignInput(), { target: { value: "0" } });
    fireEvent.click(saveButton());

    await waitFor(() => {
      expect(updateSettings).toHaveBeenCalledWith({
        campaignPct: 0,
        globalPct: 5,
        globalEnabled: true,
      });
    });
  });
});

describe("HoldoutCard save", () => {
  it("sends the whole policy, writes the cache, refreshes campaigns and toasts", async () => {
    const saved = policy({ campaignPct: 20 });
    updateSettings.mockResolvedValue(saved);
    const { invalidate, setData } = await loaded();

    fireEvent.change(campaignInput(), { target: { value: "20" } });
    fireEvent.click(saveButton());

    await waitFor(() => {
      expect(updateSettings).toHaveBeenCalledWith({
        campaignPct: 20,
        globalPct: 5,
        globalEnabled: true,
      });
    });
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Holdout policy saved.")
    );
    expect(setData).toHaveBeenCalledWith(settingsKey, saved);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: campaignKeys.all });
    // The badge and form now read the saved policy and Save is clean again.
    expect(await screen.findByText("20% per campaign")).toBeInTheDocument();
    expect(saveButton()).toBeDisabled();
  });

  it("sends the global percentage even when the global control is switched off", async () => {
    updateSettings.mockResolvedValue(policy({ globalEnabled: false }));
    await loaded();

    fireEvent.click(globalSwitch());
    fireEvent.click(saveButton());

    await waitFor(() => {
      expect(updateSettings).toHaveBeenCalledWith({
        campaignPct: 10,
        globalPct: 5,
        globalEnabled: false,
      });
    });
  });

  it("shows Saving and locks the form while the save is in flight", async () => {
    let finish: (value: HoldoutPolicy) => void = () => undefined;
    updateSettings.mockReturnValue(
      new Promise<HoldoutPolicy>((resolve) => {
        finish = resolve;
      })
    );
    await loaded();

    fireEvent.change(campaignInput(), { target: { value: "20" } });
    fireEvent.click(saveButton());

    expect(
      await screen.findByRole("button", { name: "Saving…" })
    ).toBeDisabled();
    expect(campaignInput()).toBeDisabled();
    expect(globalSwitch()).toBeDisabled();
    expect(screen.getByRole("button", { name: "Rotate seed" })).toBeDisabled();
    finish(policy({ campaignPct: 20 }));
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Holdout policy saved.")
    );
  });

  it("keeps the edit, toasts the message and writes nothing when the save fails", async () => {
    updateSettings.mockRejectedValue(new Error("campaignPct must be <= 100"));
    const { invalidate, setData } = await loaded();

    fireEvent.change(campaignInput(), { target: { value: "20" } });
    fireEvent.click(saveButton());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("campaignPct must be <= 100")
    );
    expect(toast.success).not.toHaveBeenCalled();
    expect(setData).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
    expect(campaignInput().value).toBe("20");
    expect(saveButton()).toBeEnabled();
    expect(screen.getByText("10% per campaign")).toBeInTheDocument();
  });

  it("uses a generic message when the save fails without an Error", async () => {
    updateSettings.mockRejectedValue("nope");
    await loaded();

    fireEvent.change(campaignInput(), { target: { value: "20" } });
    fireEvent.click(saveButton());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Couldn't save the holdout policy."
      )
    );
  });
});

describe("HoldoutCard rotate seed", () => {
  it("asks only to rotate the seed, then writes the cache and refreshes campaigns", async () => {
    const rotated = policy({ rotatedAt: "2026-06-01T12:00:00.000Z" });
    updateSettings.mockResolvedValue(rotated);
    const { invalidate, setData } = await loaded();

    fireEvent.click(screen.getByRole("button", { name: "Rotate seed" }));

    await waitFor(() => {
      expect(updateSettings).toHaveBeenCalledWith({ rotateSeed: true });
    });
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        "Holdout seed rotated - the global control reshuffles."
      )
    );
    expect(setData).toHaveBeenCalledWith(settingsKey, rotated);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: campaignKeys.all });
    expect(
      await screen.findByText(/Last rotated Jun .*2026/)
    ).toBeInTheDocument();
  });

  it("shows Rotating and disables the controls while in flight", async () => {
    updateSettings.mockReturnValue(new Promise(() => undefined));
    await loaded();

    fireEvent.click(screen.getByRole("button", { name: "Rotate seed" }));

    expect(
      await screen.findByRole("button", { name: "Rotating…" })
    ).toBeDisabled();
    expect(campaignInput()).toBeDisabled();
  });

  it("toasts the message and writes nothing when rotating fails", async () => {
    updateSettings.mockRejectedValue(new Error("Forbidden"));
    const { invalidate, setData } = await loaded();

    fireEvent.click(screen.getByRole("button", { name: "Rotate seed" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Forbidden"));
    expect(toast.success).not.toHaveBeenCalled();
    expect(setData).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Rotate seed" })).toBeEnabled();
  });

  it("uses a generic message when rotating fails without an Error", async () => {
    updateSettings.mockRejectedValue(undefined);
    await loaded();

    fireEvent.click(screen.getByRole("button", { name: "Rotate seed" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Couldn't rotate the seed.")
    );
  });

  // Changed on purpose (was: "replaces an unsaved edit with the saved policy
  // after a rotation"): a rotation must not discard unsaved edits.
  it("keeps an unsaved edit after a rotation", async () => {
    updateSettings.mockResolvedValue(
      policy({ rotatedAt: "2026-06-01T12:00:00.000Z" })
    );
    await loaded();

    fireEvent.change(campaignInput(), { target: { value: "40" } });
    fireEvent.click(screen.getByRole("button", { name: "Rotate seed" }));

    expect(
      await screen.findByText(/Last rotated Jun .*2026/)
    ).toBeInTheDocument();
    expect(campaignInput().value).toBe("40");
    expect(saveButton()).toBeEnabled();
  });
});
