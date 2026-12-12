import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SmartSendingCard } from "./smart-sending-card";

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
vi.mock("@/campaigns", () => ({ campaignKeys: { all: ["campaigns"] } }));
const service = vi.hoisted(() => ({
  getSettings: vi.fn(),
  updateSettings: vi.fn(),
}));
vi.mock("@/settings/smart-sending.service", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  smartSendingService: service,
}));

const saved = {
  windowHours: 24,
  enabledByDefault: false,
  isCustomWindow: true,
  defaultWindowHours: 10,
};

function renderCard() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  client.setQueryData(["campaigns", "list"], ["a campaign"]);
  const invalidate = vi.spyOn(client, "invalidateQueries");
  render(
    <QueryClientProvider client={client}>
      <SmartSendingCard />
    </QueryClientProvider>
  );
  return { client, invalidate };
}

const windowInput = () =>
  screen.getByRole("spinbutton", {
    name: "Suppression window",
  }) as HTMLInputElement;
const defaultSwitch = () =>
  screen.getByRole("switch", { name: "On by default for new campaigns" });
const saveButton = () => screen.getByRole("button", { name: /^Save changes$/ });
const RANGE_ERROR = "Enter a whole number between 1 and 168.";

describe("SmartSendingCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    roleState.role = "OWNER";
    service.getSettings.mockResolvedValue(saved);
  });

  it("shows only the title while the settings load", () => {
    service.getSettings.mockReturnValue(new Promise(() => undefined));
    renderCard();

    expect(screen.getByText("Smart Sending")).toBeInTheDocument();
    expect(screen.queryByRole("spinbutton")).toBeNull();
    expect(screen.queryByText(/Couldn't load/)).toBeNull();
  });

  it("shows the saved window and default toggle with the save button disabled", async () => {
    renderCard();

    expect(await screen.findByText("24h")).toBeInTheDocument();
    expect(windowInput()).toHaveValue(24);
    expect(defaultSwitch()).not.toBeChecked();
    expect(saveButton()).toBeDisabled();
    expect(screen.queryByText(RANGE_ERROR)).toBeNull();
  });

  it("marks the badge as the default when the org has not set its own window", async () => {
    service.getSettings.mockResolvedValue({
      ...saved,
      windowHours: 10,
      isCustomWindow: false,
      enabledByDefault: true,
    });
    renderCard();

    expect(await screen.findByText("10h (default)")).toBeInTheDocument();
    expect(windowInput()).toHaveValue(10);
    expect(defaultSwitch()).toBeChecked();
    expect(screen.queryByRole("button", { name: /Reset to/ })).toBeNull();
  });

  it("offers a retry when the settings fail to load", async () => {
    service.getSettings.mockRejectedValueOnce(new Error("boom"));
    renderCard();

    expect(
      await screen.findByText(/Couldn't load Smart Sending settings\./)
    ).toBeInTheDocument();
    expect(screen.queryByRole("spinbutton")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByText("24h")).toBeInTheDocument();
    expect(service.getSettings).toHaveBeenCalledTimes(2);
  });

  it("lets a member read the settings but not change them", async () => {
    roleState.role = "MEMBER";
    renderCard();

    await screen.findByText("24h");
    expect(windowInput()).toBeDisabled();
    expect(defaultSwitch()).toBeDisabled();
    expect(screen.queryByRole("button", { name: /Save changes/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Reset to/ })).toBeNull();
    expect(
      screen.getByText("Only owners and admins can change Smart Sending.")
    ).toBeInTheDocument();
  });

  it("treats an unknown role as read-only", async () => {
    roleState.role = null;
    renderCard();

    await screen.findByText("24h");
    expect(windowInput()).toBeDisabled();
    expect(screen.queryByRole("button", { name: /Save changes/ })).toBeNull();
  });

  it("lets an admin change the settings", async () => {
    roleState.role = "ADMIN";
    renderCard();

    await screen.findByText("24h");
    expect(windowInput()).toBeEnabled();
    expect(saveButton()).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Reset to 10h default" })
    ).toBeInTheDocument();
  });

  it("resets the draft to the platform default without saving it", async () => {
    renderCard();
    await screen.findByText("24h");

    fireEvent.click(
      screen.getByRole("button", { name: "Reset to 10h default" })
    );

    expect(windowInput()).toHaveValue(10);
    expect(saveButton()).toBeEnabled();
    expect(service.updateSettings).not.toHaveBeenCalled();
    // The badge still shows what is saved.
    expect(screen.getByText("24h")).toBeInTheDocument();
  });

  it("saves the window and the default toggle, then refreshes the campaign estimates", async () => {
    service.updateSettings.mockResolvedValue({
      ...saved,
      windowHours: 48,
      enabledByDefault: true,
    });
    const { client, invalidate } = renderCard();
    await screen.findByText("24h");

    fireEvent.change(windowInput(), { target: { value: "48" } });
    fireEvent.click(defaultSwitch());
    fireEvent.click(saveButton());

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        "Smart Sending window set to 48h."
      )
    );
    expect(service.updateSettings).toHaveBeenCalledTimes(1);
    expect(service.updateSettings).toHaveBeenCalledWith({
      windowHours: 48,
      enabledByDefault: true,
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["campaigns"] });
    expect(client.getQueryState(["campaigns", "list"])?.isInvalidated).toBe(
      true
    );
    // The response is written to the cache; the settings are not refetched.
    expect(await screen.findByText("48h")).toBeInTheDocument();
    expect(service.getSettings).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(saveButton()).toBeDisabled());
  });

  it("saves turning the default off with the window as it stands", async () => {
    service.getSettings.mockResolvedValue({ ...saved, enabledByDefault: true });
    service.updateSettings.mockResolvedValue(saved);
    renderCard();
    await screen.findByText("24h");

    fireEvent.click(defaultSwitch());
    fireEvent.click(saveButton());

    await waitFor(() =>
      expect(service.updateSettings).toHaveBeenCalledWith({
        windowHours: 24,
        enabledByDefault: false,
      })
    );
  });

  it("is clean again when the draft is changed back to what is saved", async () => {
    renderCard();
    await screen.findByText("24h");

    fireEvent.change(windowInput(), { target: { value: "25" } });
    expect(saveButton()).toBeEnabled();
    fireEvent.change(windowInput(), { target: { value: "24" } });
    expect(saveButton()).toBeDisabled();
  });

  it.each([
    ["the lowest", "1"],
    ["the highest", "168"],
  ])("accepts %s allowed window", async (_name, value) => {
    renderCard();
    await screen.findByText("24h");

    fireEvent.change(windowInput(), { target: { value } });

    expect(screen.queryByText(RANGE_ERROR)).toBeNull();
    expect(saveButton()).toBeEnabled();
  });

  it.each([
    ["zero", "0"],
    ["negative", "-5"],
    ["over the maximum", "169"],
    ["fractional", "2.5"],
  ])("explains and blocks a window that is %s", async (_name, value) => {
    renderCard();
    await screen.findByText("24h");

    fireEvent.change(windowInput(), { target: { value } });

    expect(screen.getByText(RANGE_ERROR)).toBeInTheDocument();
    expect(saveButton()).toBeDisabled();
    fireEvent.click(saveButton());
    expect(service.updateSettings).not.toHaveBeenCalled();
  });

  // Changed on purpose (was: "blocks a blank window without showing the error
  // text"): a blank window blocks Save and now explains why.
  it("blocks a blank window and shows the error text", async () => {
    renderCard();
    await screen.findByText("24h");

    fireEvent.change(windowInput(), { target: { value: "" } });

    expect(screen.getByText(RANGE_ERROR)).toBeInTheDocument();
    expect(saveButton()).toBeDisabled();
  });

  it("disables the controls and shows Saving while the save is in flight", async () => {
    let finish: (v: unknown) => void = () => undefined;
    service.updateSettings.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      })
    );
    renderCard();
    await screen.findByText("24h");

    fireEvent.change(windowInput(), { target: { value: "30" } });
    fireEvent.click(saveButton());

    expect(
      await screen.findByRole("button", { name: "Saving…" })
    ).toBeDisabled();
    expect(windowInput()).toBeDisabled();
    expect(defaultSwitch()).toBeDisabled();
    expect(screen.getByRole("button", { name: /Reset to/ })).toBeDisabled();

    finish({ ...saved, windowHours: 30 });
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
  });

  it("toasts the server's message and writes nothing when the save is rejected", async () => {
    service.updateSettings.mockRejectedValue(new Error("Window too long"));
    const { client, invalidate } = renderCard();
    await screen.findByText("24h");

    fireEvent.change(windowInput(), { target: { value: "30" } });
    fireEvent.click(saveButton());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Window too long")
    );
    expect(toast.success).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
    expect(client.getQueryState(["campaigns", "list"])?.isInvalidated).toBe(
      false
    );
    expect(screen.getByText("24h")).toBeInTheDocument();
    expect(windowInput()).toHaveValue(30);
    expect(saveButton()).toBeEnabled();
    expect(service.getSettings).toHaveBeenCalledTimes(1);
  });

  it("uses a generic toast when the rejection is not an Error", async () => {
    service.updateSettings.mockRejectedValue("nope");
    renderCard();
    await screen.findByText("24h");

    fireEvent.click(defaultSwitch());
    fireEvent.click(saveButton());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Couldn't save Smart Sending.")
    );
  });
});
