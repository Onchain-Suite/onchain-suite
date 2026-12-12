import {
  QueryClient,
  QueryClientProvider,
  queryOptions,
} from "@tanstack/react-query";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { RevenueEventsCard } from "./revenue-events-card";
import {
  type ProjectSettingsFormData,
  projectSettingsKeys,
  projectSettingsService,
} from "@/settings/project-settings.service";

const org = vi.hoisted(() => ({ id: "org-1" as string | null }));
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({ organizationId: org.id }),
}));
const toast = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
}));
vi.mock("sonner", () => ({ toast }));
const catalog = vi.hoisted(() => ({ fetch: vi.fn() }));
vi.mock("@/integrations", () => ({
  connectionsQueries: {
    eventsCatalog: (orgId: string | null) =>
      queryOptions({
        queryKey: ["events", "catalog", orgId],
        retry: false,
        queryFn: () => catalog.fetch(orgId),
      }),
  },
}));

const get = vi.spyOn(projectSettingsService, "getProjectSettings");
const save = vi.spyOn(projectSettingsService, "saveProjectSettings");

const settings = (
  revenueEvents?: ProjectSettingsFormData["revenueEvents"]
): ProjectSettingsFormData => ({
  name: "Acme",
  email: "a@acme.test",
  phone: "",
  taxId: "",
  address: "",
  timezone: "UTC",
  tokenTicker: "ACME",
  primaryChains: ["ethereum"],
  contractAddresses: [],
  treasuryWallets: [],
  teamWallets: [],
  revenueEvents,
});

function renderCard() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <RevenueEventsCard />
    </QueryClientProvider>
  );
  return client;
}

const nameInputs = () =>
  screen.getAllByLabelText("Event name") as HTMLInputElement[];
const fieldInputs = () =>
  screen.getAllByLabelText("Amount field") as HTMLInputElement[];
const addButton = () => screen.getByRole("button", { name: "Add event" });
const saveButton = () =>
  screen.getByRole("button", { name: /Save revenue events|Saving…/ });
const type = (el: HTMLElement, value: string) =>
  fireEvent.change(el, { target: { value } });
const EMPTY = /No revenue events\./;
const confirmRemove = async () =>
  fireEvent.click(
    within(await screen.findByRole("alertdialog")).getByRole("button", {
      name: "Remove",
    })
  );

describe("RevenueEventsCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    org.id = "org-1";
    get.mockResolvedValue(
      settings([
        { eventName: "trade_settled", amountField: "usd_value" },
        { eventName: "subscription_paid" },
      ])
    );
    catalog.fetch.mockResolvedValue({
      events: [{ event: "trade_settled" }, { event: "page_view" }],
    });
  });

  afterEach(() => {
    get.mockReset();
    save.mockReset();
  });

  it("lists the saved revenue events, leaving the amount field blank when unset", async () => {
    renderCard();

    await waitFor(() => expect(nameInputs()).toHaveLength(2));
    expect(get).toHaveBeenCalledWith("org-1");
    expect(nameInputs().map((i) => i.value)).toEqual([
      "trade_settled",
      "subscription_paid",
    ]);
    expect(fieldInputs().map((i) => i.value)).toEqual(["usd_value", ""]);
    expect(fieldInputs()[1]).toHaveAttribute("placeholder", "revenue_usd");
    expect(screen.queryByText(EMPTY)).toBeNull();
    expect(
      screen.queryByRole("button", { name: /Save revenue events/ })
    ).toBeNull();
    expect(addButton()).toBeEnabled();
  });

  it("suggests the product event names from the catalog", async () => {
    renderCard();

    await waitFor(() => expect(catalog.fetch).toHaveBeenCalledWith("org-1"));
    await waitFor(() =>
      expect(
        Array.from(document.querySelectorAll("datalist option")).map((o) =>
          o.getAttribute("value")
        )
      ).toEqual(["trade_settled", "page_view"])
    );
  });

  it("offers no suggestions when the catalog fails", async () => {
    catalog.fetch.mockRejectedValue(new Error("no catalog"));
    renderCard();

    await waitFor(() => expect(nameInputs()).toHaveLength(2));
    await waitFor(() => expect(catalog.fetch).toHaveBeenCalled());
    expect(document.querySelectorAll("datalist option")).toHaveLength(0);
  });

  it("explains the empty state and still allows adding an event", async () => {
    get.mockResolvedValue(settings([]));
    renderCard();

    expect(await screen.findByText(EMPTY)).toBeInTheDocument();
    await waitFor(() => expect(addButton()).toBeEnabled());
  });

  it("treats settings with no revenue events field as empty", async () => {
    get.mockResolvedValue(settings(undefined));
    renderCard();

    expect(await screen.findByText(EMPTY)).toBeInTheDocument();
    await waitFor(() => expect(addButton()).toBeEnabled());
  });

  it("shows a skeleton, not the empty state, and locks Add while the settings load", () => {
    get.mockReturnValue(new Promise(() => undefined));
    const { container } = render(
      <QueryClientProvider client={new QueryClient()}>
        <RevenueEventsCard />
      </QueryClientProvider>
    );

    expect(screen.queryByText(EMPTY)).toBeNull();
    expect(container.querySelector("[data-slot='skeleton']")).not.toBeNull();
    expect(addButton()).toBeDisabled();
  });

  it("shows an error with Retry, not the empty state, and keeps Add locked when the settings fail to load", async () => {
    get.mockRejectedValue(new Error("boom"));
    renderCard();

    expect(
      await screen.findByText(/Couldn't load your revenue events/)
    ).toBeInTheDocument();
    expect(screen.queryByText(EMPTY)).toBeNull();
    expect(addButton()).toBeDisabled();

    get.mockResolvedValue(settings([{ eventName: "trade_settled" }]));
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    await waitFor(() => expect(nameInputs()).toHaveLength(1));
    expect(screen.queryByText(/Couldn't load your revenue events/)).toBeNull();
    expect(get).toHaveBeenCalledTimes(2);
  });

  it("does not fetch anything with no organization", () => {
    org.id = null;
    renderCard();

    expect(get).not.toHaveBeenCalled();
    expect(catalog.fetch).not.toHaveBeenCalled();
    expect(addButton()).toBeDisabled();
  });

  it("locks Add once the list is at the limit and says so", async () => {
    get.mockResolvedValue(
      settings(
        Array.from({ length: 50 }, (_, i) => ({ eventName: `event_${i}` }))
      )
    );
    renderCard();

    await waitFor(() => expect(nameInputs()).toHaveLength(50));
    expect(addButton()).toBeDisabled();
    expect(screen.getByText(/Up to 50 events\./)).toBeInTheDocument();
  });

  it("adds a blank row and offers Save and Discard", async () => {
    renderCard();
    await waitFor(() => expect(nameInputs()).toHaveLength(2));

    fireEvent.click(addButton());

    expect(nameInputs()).toHaveLength(3);
    expect(nameInputs()[2]).toHaveValue("");
    expect(saveButton()).toBeEnabled();
    expect(
      screen.getByRole("button", { name: "Discard changes" })
    ).toBeEnabled();
  });

  it("asks first and removes a row by event name only on Confirm, and a nameless one as event", async () => {
    renderCard();
    await waitFor(() => expect(nameInputs()).toHaveLength(2));

    fireEvent.click(
      screen.getByRole("button", { name: "Remove trade_settled" })
    );
    expect(
      within(await screen.findByRole("alertdialog")).getByText(
        "Remove trade_settled?"
      )
    ).toBeInTheDocument();
    expect(nameInputs()).toHaveLength(2);
    await confirmRemove();
    await waitFor(() =>
      expect(nameInputs().map((i) => i.value)).toEqual(["subscription_paid"])
    );
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());

    fireEvent.click(addButton());
    fireEvent.click(screen.getByRole("button", { name: "Remove event" }));
    expect(
      within(await screen.findByRole("alertdialog")).getByText(
        "Remove this event?"
      )
    ).toBeInTheDocument();
    await confirmRemove();
    await waitFor(() =>
      expect(nameInputs().map((i) => i.value)).toEqual(["subscription_paid"])
    );
  });

  it("keeps the row when the remove confirm is cancelled or dismissed with Escape", async () => {
    renderCard();
    await waitFor(() => expect(nameInputs()).toHaveLength(2));

    fireEvent.click(
      screen.getByRole("button", { name: "Remove trade_settled" })
    );
    fireEvent.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Cancel",
      })
    );
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());

    fireEvent.click(
      screen.getByRole("button", { name: "Remove trade_settled" })
    );
    fireEvent.keyDown(await screen.findByRole("alertdialog"), {
      key: "Escape",
    });
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());

    expect(nameInputs()).toHaveLength(2);
    expect(
      screen.queryByRole("button", { name: /Save revenue events/ })
    ).toBeNull();
  });

  it("discards edits and goes back to what is saved", async () => {
    renderCard();
    await waitFor(() => expect(nameInputs()).toHaveLength(2));

    type(nameInputs()[0], "changed");
    fireEvent.click(screen.getByRole("button", { name: "Discard changes" }));

    expect(nameInputs().map((i) => i.value)).toEqual([
      "trade_settled",
      "subscription_paid",
    ]);
    expect(
      screen.queryByRole("button", { name: /Save revenue events/ })
    ).toBeNull();
    expect(save).not.toHaveBeenCalled();
  });

  it("saves trimmed events, dropping blank rows and omitting an empty amount field", async () => {
    const saved = settings([
      { eventName: "trade_settled", amountField: "usd_value" },
      { eventName: "refund.issued" },
    ]);
    save.mockResolvedValue(saved);
    const client = renderCard();
    await waitFor(() => expect(nameInputs()).toHaveLength(2));

    type(nameInputs()[1], "  refund.issued  ");
    fireEvent.click(addButton());
    fireEvent.click(saveButton());

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Revenue events saved")
    );
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith(
      {
        ...settings(),
        revenueEvents: [
          { eventName: "trade_settled", amountField: "usd_value" },
          { eventName: "refund.issued" },
        ],
      },
      "org-1"
    );
    // The response is written to the cache and the draft is closed.
    expect(client.getQueryData(projectSettingsKeys.detail("org-1"))).toEqual(
      saved
    );
    expect(get).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: /Save revenue events/ })
      ).toBeNull()
    );
    expect(nameInputs().map((i) => i.value)).toEqual([
      "trade_settled",
      "refund.issued",
    ]);
  });

  it("saves an emptied list as an empty array", async () => {
    save.mockResolvedValue(settings([]));
    renderCard();
    await waitFor(() => expect(nameInputs()).toHaveLength(2));

    fireEvent.click(
      screen.getByRole("button", { name: "Remove trade_settled" })
    );
    await confirmRemove();
    await waitFor(() => expect(nameInputs()).toHaveLength(1));
    fireEvent.click(
      await screen.findByRole("button", { name: "Remove subscription_paid" })
    );
    await confirmRemove();
    expect(await screen.findByText(EMPTY)).toBeInTheDocument();
    fireEvent.click(saveButton());

    await waitFor(() => expect(save).toHaveBeenCalled());
    expect(save).toHaveBeenCalledWith(
      { ...settings(), revenueEvents: [] },
      "org-1"
    );
  });

  it("disables Save and shows Saving while the save is in flight", async () => {
    let finish: (v: ProjectSettingsFormData) => void = () => undefined;
    save.mockReturnValue(
      new Promise<ProjectSettingsFormData>((resolve) => {
        finish = resolve;
      })
    );
    renderCard();
    await waitFor(() => expect(nameInputs()).toHaveLength(2));

    fireEvent.click(addButton());
    fireEvent.click(saveButton());

    await waitFor(() => expect(saveButton()).toHaveTextContent("Saving…"));
    expect(saveButton()).toBeDisabled();

    finish(settings([]));
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
  });

  it("toasts the error, keeps the draft and writes nothing when the save is rejected", async () => {
    save.mockRejectedValue(new Error("Failed to update project settings"));
    const client = renderCard();
    await waitFor(() => expect(nameInputs()).toHaveLength(2));
    const before = client.getQueryData(projectSettingsKeys.detail("org-1"));

    type(nameInputs()[1], "renamed");
    fireEvent.click(saveButton());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Failed to update project settings"
      )
    );
    expect(toast.success).not.toHaveBeenCalled();
    expect(client.getQueryData(projectSettingsKeys.detail("org-1"))).toBe(
      before
    );
    expect(nameInputs()[1]).toHaveValue("renamed");
    expect(saveButton()).toBeEnabled();
  });

  it("uses a generic toast when the save is rejected without an Error", async () => {
    save.mockRejectedValue("nope");
    renderCard();
    await waitFor(() => expect(nameInputs()).toHaveLength(2));

    fireEvent.click(addButton());
    fireEvent.click(saveButton());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Failed to save revenue events")
    );
  });

  describe("validation", () => {
    it("asks for a name when only an amount field is filled", async () => {
      renderCard();
      await waitFor(() => expect(nameInputs()).toHaveLength(2));

      fireEvent.click(addButton());
      type(fieldInputs()[2], "amount");

      expect(screen.getByText("Enter an event name")).toBeInTheDocument();
      expect(nameInputs()[2]).toHaveAttribute("aria-invalid", "true");
      expect(saveButton()).toBeDisabled();
    });

    it.each([
      ["a space", "trade settled"],
      ["a slash", "trade/settled"],
      ["65 characters", "a".repeat(65)],
    ])("rejects an event name with %s", async (_name, value) => {
      renderCard();
      await waitFor(() => expect(nameInputs()).toHaveLength(2));

      type(nameInputs()[0], value);

      expect(
        screen.getByText(
          "Letters, numbers and _ . : - only, up to 64 characters, no spaces"
        )
      ).toBeInTheDocument();
      expect(nameInputs()[0]).toHaveAttribute("aria-invalid", "true");
      expect(saveButton()).toBeDisabled();
    });

    it("accepts the allowed punctuation and exactly 64 characters", async () => {
      renderCard();
      await waitFor(() => expect(nameInputs()).toHaveLength(2));

      type(nameInputs()[0], "a".repeat(64));
      type(nameInputs()[1], "Ab_1.2:3-4");

      expect(screen.queryByText(/Letters, numbers and _/)).toBeNull();
      expect(saveButton()).toBeEnabled();
    });

    it("flags a duplicate name case-insensitively on the later row", async () => {
      renderCard();
      await waitFor(() => expect(nameInputs()).toHaveLength(2));

      type(nameInputs()[1], "TRADE_SETTLED");

      expect(
        screen.getByText('"TRADE_SETTLED" is already listed')
      ).toBeInTheDocument();
      expect(nameInputs()[0]).not.toHaveAttribute("aria-invalid");
      expect(nameInputs()[1]).toHaveAttribute("aria-invalid", "true");
      expect(saveButton()).toBeDisabled();
    });

    it.each([
      ["a dash", "usd-value"],
      ["a dot", "a.b"],
      ["a space", "usd value"],
      ["65 characters", "a".repeat(65)],
    ])("rejects an amount field with %s", async (_name, value) => {
      renderCard();
      await waitFor(() => expect(nameInputs()).toHaveLength(2));

      type(fieldInputs()[0], value);

      expect(
        screen.getByText(
          "A top-level payload key: letters, numbers and _ only, up to 64 characters"
        )
      ).toBeInTheDocument();
      expect(fieldInputs()[0]).toHaveAttribute("aria-invalid", "true");
      expect(saveButton()).toBeDisabled();
    });

    it("never calls save while a row is invalid", async () => {
      renderCard();
      await waitFor(() => expect(nameInputs()).toHaveLength(2));

      type(nameInputs()[0], "bad name");
      fireEvent.click(saveButton());

      expect(save).not.toHaveBeenCalled();
    });

    it("recovers once the invalid row is fixed", async () => {
      renderCard();
      await waitFor(() => expect(nameInputs()).toHaveLength(2));

      type(nameInputs()[0], "bad name");
      type(nameInputs()[0], "good_name");

      expect(screen.queryByText(/Letters, numbers and _/)).toBeNull();
      expect(saveButton()).toBeEnabled();
    });

    it("says when a saved list is over the limit and blocks the save", async () => {
      get.mockResolvedValue(
        settings(
          Array.from({ length: 51 }, (_, i) => ({ eventName: `event_${i}` }))
        )
      );
      renderCard();
      await waitFor(() => expect(nameInputs()).toHaveLength(51));

      type(nameInputs()[0], "event_renamed");

      expect(screen.getByText("At most 50 revenue events")).toBeInTheDocument();
      expect(saveButton()).toBeDisabled();
    });
  });
});
