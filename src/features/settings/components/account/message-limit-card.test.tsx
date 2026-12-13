import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MessageLimitCard } from "./message-limit-card";

const roleState = vi.hoisted(() => ({ role: "OWNER" as string | null }));
vi.mock("@/hooks/client/use-my-org-role", () => ({
  useMyOrgRole: () => ({ role: roleState.role, loading: false }),
}));
const toast = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
}));
vi.mock("sonner", () => ({ toast }));
const service = vi.hoisted(() => ({
  getFrequencyCap: vi.fn(),
  updateFrequencyCap: vi.fn(),
}));
vi.mock("@/settings/messaging-settings.service", () => ({
  messagingSettingsService: service,
}));

function renderCard() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const view = render(
    <QueryClientProvider client={client}>
      <MessageLimitCard />
    </QueryClientProvider>
  );
  return { client, view };
}

const enabledSwitch = () =>
  screen.getByRole("switch", { name: "Limit messages per contact" });
const maxInput = () =>
  screen.getByRole("spinbutton", {
    name: "Messages per contact",
  }) as HTMLInputElement;
const daysInput = () =>
  screen.getByRole("spinbutton", { name: "Days" }) as HTMLInputElement;
const saveButton = () => screen.getByRole("button", { name: /^Save changes$/ });
const RANGE_ERROR = "Use 1 to 100 messages and 1 to 90 days.";

const on = { enabled: true, maxPerContact: 3, windowDays: 7 };

describe("MessageLimitCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    roleState.role = "OWNER";
    service.getFrequencyCap.mockResolvedValue(on);
  });

  it("shows only the title while the settings load", () => {
    service.getFrequencyCap.mockReturnValue(new Promise(() => undefined));
    renderCard();

    expect(screen.getByText("Message limit per contact")).toBeInTheDocument();
    expect(screen.queryByRole("switch")).toBeNull();
    expect(screen.queryByText(/Couldn't load/)).toBeNull();
  });

  it("shows the saved limit in the badge and the boxes", async () => {
    renderCard();

    expect(await screen.findByText("3 every 7 days")).toBeInTheDocument();
    expect(enabledSwitch()).toBeChecked();
    expect(maxInput()).toHaveValue(3);
    expect(daysInput()).toHaveValue(7);
    expect(maxInput()).toBeEnabled();
    expect(saveButton()).toBeDisabled();
    expect(screen.queryByText(RANGE_ERROR)).toBeNull();
  });

  it("says every day for a one-day window", async () => {
    service.getFrequencyCap.mockResolvedValue({
      enabled: true,
      maxPerContact: 1,
      windowDays: 1,
    });
    renderCard();

    expect(await screen.findByText("1 every day")).toBeInTheDocument();
  });

  it("shows Off and locks the number boxes when the limit is off", async () => {
    service.getFrequencyCap.mockResolvedValue({
      enabled: false,
      maxPerContact: 5,
      windowDays: 14,
    });
    renderCard();

    expect(await screen.findByText("Off")).toBeInTheDocument();
    expect(enabledSwitch()).not.toBeChecked();
    expect(maxInput()).toHaveValue(5);
    expect(daysInput()).toHaveValue(14);
    expect(maxInput()).toBeDisabled();
    expect(daysInput()).toBeDisabled();
  });

  it("renders nothing on a backend that does not serve the setting", async () => {
    service.getFrequencyCap.mockResolvedValue(null);
    const { view } = renderCard();

    await waitFor(() => expect(service.getFrequencyCap).toHaveBeenCalled());
    await waitFor(() => expect(view.container).toBeEmptyDOMElement());
  });

  it("offers a retry when the settings fail to load", async () => {
    service.getFrequencyCap.mockRejectedValueOnce(new Error("boom"));
    renderCard();

    expect(
      await screen.findByText(/Couldn't load the message limit\./)
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByText("3 every 7 days")).toBeInTheDocument();
    expect(service.getFrequencyCap).toHaveBeenCalledTimes(2);
  });

  it("lets a member read the limit but not change it", async () => {
    roleState.role = "MEMBER";
    renderCard();

    await screen.findByText("3 every 7 days");
    expect(enabledSwitch()).toBeDisabled();
    expect(maxInput()).toBeDisabled();
    expect(daysInput()).toBeDisabled();
    expect(screen.queryByRole("button", { name: /Save changes/ })).toBeNull();
    expect(
      screen.getByText("Only owners and admins can change the message limit.")
    ).toBeInTheDocument();
  });

  it("treats an unknown role as read-only", async () => {
    roleState.role = null;
    renderCard();

    await screen.findByText("3 every 7 days");
    expect(enabledSwitch()).toBeDisabled();
    expect(screen.queryByRole("button", { name: /Save changes/ })).toBeNull();
  });

  it("lets an admin change the limit", async () => {
    roleState.role = "ADMIN";
    renderCard();

    await screen.findByText("3 every 7 days");
    expect(enabledSwitch()).toBeEnabled();
    expect(saveButton()).toBeInTheDocument();
  });

  it("saves new numbers and updates the badge from the response without refetching", async () => {
    service.updateFrequencyCap.mockResolvedValue({
      enabled: true,
      maxPerContact: 5,
      windowDays: 30,
    });
    renderCard();
    await screen.findByText("3 every 7 days");

    fireEvent.change(maxInput(), { target: { value: "5" } });
    fireEvent.change(daysInput(), { target: { value: "30" } });
    // The draft alone does not touch the badge.
    expect(screen.getByText("3 every 7 days")).toBeInTheDocument();
    fireEvent.click(saveButton());

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Message limit saved.")
    );
    expect(service.updateFrequencyCap).toHaveBeenCalledTimes(1);
    expect(service.updateFrequencyCap).toHaveBeenCalledWith({
      enabled: true,
      maxPerContact: 5,
      windowDays: 30,
    });
    expect(await screen.findByText("5 every 30 days")).toBeInTheDocument();
    expect(service.getFrequencyCap).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(saveButton()).toBeDisabled());
  });

  it("saves turning the limit off with the numbers as they stand", async () => {
    service.updateFrequencyCap.mockResolvedValue({ ...on, enabled: false });
    renderCard();
    await screen.findByText("3 every 7 days");

    fireEvent.click(enabledSwitch());
    expect(maxInput()).toBeDisabled();
    fireEvent.click(saveButton());

    await waitFor(() =>
      expect(service.updateFrequencyCap).toHaveBeenCalledWith({
        enabled: false,
        maxPerContact: 3,
        windowDays: 7,
      })
    );
    expect(await screen.findByText("Off")).toBeInTheDocument();
  });

  it("is clean again when the draft is changed back to what is saved", async () => {
    renderCard();
    await screen.findByText("3 every 7 days");

    fireEvent.change(maxInput(), { target: { value: "4" } });
    expect(saveButton()).toBeEnabled();
    fireEvent.change(maxInput(), { target: { value: "3" } });
    expect(saveButton()).toBeDisabled();
  });

  it.each([
    ["the lowest", "1", "1"],
    ["the highest", "100", "90"],
  ])("accepts %s allowed numbers", async (_name, max, days) => {
    renderCard();
    await screen.findByText("3 every 7 days");

    fireEvent.change(maxInput(), { target: { value: max } });
    fireEvent.change(daysInput(), { target: { value: days } });

    expect(screen.queryByText(RANGE_ERROR)).toBeNull();
    expect(maxInput()).toHaveAttribute("aria-invalid", "false");
    expect(daysInput()).toHaveAttribute("aria-invalid", "false");
    expect(saveButton()).toBeEnabled();
  });

  it.each([
    ["zero messages", "max", "0"],
    ["a negative number of messages", "max", "-1"],
    ["too many messages", "max", "101"],
    ["a fractional number of messages", "max", "2.5"],
    ["blank messages", "max", ""],
    ["zero days", "days", "0"],
    ["too many days", "days", "91"],
    ["a fractional number of days", "days", "1.5"],
    ["blank days", "days", ""],
  ])("blocks the save for %s", async (_name, which, value) => {
    renderCard();
    await screen.findByText("3 every 7 days");

    const input = which === "max" ? maxInput() : daysInput();
    fireEvent.change(input, { target: { value } });

    expect(screen.getByText(RANGE_ERROR)).toBeInTheDocument();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(saveButton()).toBeDisabled();
    fireEvent.click(saveButton());
    expect(service.updateFrequencyCap).not.toHaveBeenCalled();
  });

  it("hides the range error while the switch is off and saves without the invalid number", async () => {
    service.updateFrequencyCap.mockResolvedValue({ ...on, enabled: false });
    renderCard();
    await screen.findByText("3 every 7 days");

    fireEvent.change(maxInput(), { target: { value: "0" } });
    expect(screen.getByText(RANGE_ERROR)).toBeInTheDocument();
    fireEvent.click(enabledSwitch());

    expect(screen.queryByText(RANGE_ERROR)).toBeNull();
    expect(saveButton()).toBeEnabled();
    fireEvent.click(saveButton());
    await waitFor(() =>
      expect(service.updateFrequencyCap).toHaveBeenCalledWith({
        enabled: false,
        windowDays: 7,
      })
    );
  });

  it("disables the controls and shows Saving while the save is in flight", async () => {
    let finish: (v: unknown) => void = () => undefined;
    service.updateFrequencyCap.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      })
    );
    renderCard();
    await screen.findByText("3 every 7 days");

    fireEvent.change(maxInput(), { target: { value: "4" } });
    fireEvent.click(saveButton());

    expect(
      await screen.findByRole("button", { name: "Saving…" })
    ).toBeDisabled();
    expect(enabledSwitch()).toBeDisabled();
    expect(maxInput()).toBeDisabled();
    expect(daysInput()).toBeDisabled();

    finish({ enabled: true, maxPerContact: 4, windowDays: 7 });
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
  });

  it("toasts the server's message and keeps the draft and the badge when the save is rejected", async () => {
    service.updateFrequencyCap.mockRejectedValue(new Error("Not allowed"));
    renderCard();
    await screen.findByText("3 every 7 days");

    fireEvent.change(maxInput(), { target: { value: "9" } });
    fireEvent.click(saveButton());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Not allowed")
    );
    expect(toast.success).not.toHaveBeenCalled();
    expect(screen.getByText("3 every 7 days")).toBeInTheDocument();
    expect(maxInput()).toHaveValue(9);
    expect(saveButton()).toBeEnabled();
    expect(service.getFrequencyCap).toHaveBeenCalledTimes(1);
  });

  it("uses a generic toast when the rejection is not an Error", async () => {
    service.updateFrequencyCap.mockRejectedValue(undefined);
    renderCard();
    await screen.findByText("3 every 7 days");

    fireEvent.click(enabledSwitch());
    fireEvent.click(saveButton());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Couldn't save the message limit."
      )
    );
  });
});
