import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AiSettingsCard } from "./ai-settings-card";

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
const service = vi.hoisted(() => ({ getAi: vi.fn(), updateAi: vi.fn() }));
vi.mock("@/settings/messaging-settings.service", () => ({
  messagingSettingsService: service,
}));

function renderCard() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <AiSettingsCard />
    </QueryClientProvider>
  );
  return client;
}

const aiSwitch = () =>
  screen.getByRole("switch", {
    name: "Let Intelligence answer questions with AI",
  });
const whoSelect = () =>
  screen.getByRole("combobox", { name: "Who can ask" }) as HTMLSelectElement;
const saveButton = () => screen.getByRole("button", { name: /^Save changes$/ });

describe("AiSettingsCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    roleState.role = "OWNER";
    service.getAi.mockResolvedValue({ enabled: true, who: "everyone" });
  });

  it("shows nothing but the title while the settings load", () => {
    service.getAi.mockReturnValue(new Promise(() => undefined));
    renderCard();

    expect(screen.getByText("Intelligence AI")).toBeInTheDocument();
    expect(screen.queryByRole("switch")).toBeNull();
    expect(screen.queryByText("On")).toBeNull();
    expect(screen.queryByText("Off")).toBeNull();
    expect(screen.queryByText(/Couldn't load/)).toBeNull();
  });

  it("shows the saved settings with the save button disabled until something changes", async () => {
    renderCard();

    expect(await screen.findByText("On")).toBeInTheDocument();
    expect(aiSwitch()).toBeChecked();
    expect(whoSelect().value).toBe("everyone");
    expect(saveButton()).toBeDisabled();
  });

  it("shows Off and hides the who-can-ask select when AI is off", async () => {
    service.getAi.mockResolvedValue({ enabled: false, who: "admins" });
    renderCard();

    expect(await screen.findByText("Off")).toBeInTheDocument();
    expect(aiSwitch()).not.toBeChecked();
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("shows admins-only when that is what is saved", async () => {
    service.getAi.mockResolvedValue({ enabled: true, who: "admins" });
    renderCard();

    await screen.findByText("On");
    expect(whoSelect().value).toBe("admins");
  });

  it("offers a retry when the settings fail to load", async () => {
    service.getAi.mockRejectedValueOnce(new Error("boom"));
    renderCard();

    expect(
      await screen.findByText(/Couldn't load the AI settings\./)
    ).toBeInTheDocument();
    expect(screen.queryByRole("switch")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByRole("switch")).toBeChecked();
    expect(service.getAi).toHaveBeenCalledTimes(2);
  });

  it("lets a member read the settings but not change them", async () => {
    roleState.role = "MEMBER";
    renderCard();

    await screen.findByText("On");
    expect(aiSwitch()).toBeDisabled();
    expect(whoSelect()).toBeDisabled();
    expect(screen.queryByRole("button", { name: /Save changes/ })).toBeNull();
    expect(
      screen.getByText("Only owners and admins can change the AI settings.")
    ).toBeInTheDocument();
  });

  it("treats an unknown role as read-only", async () => {
    roleState.role = null;
    renderCard();

    await screen.findByText("On");
    expect(aiSwitch()).toBeDisabled();
    expect(screen.queryByRole("button", { name: /Save changes/ })).toBeNull();
  });

  it("lets an admin change the settings", async () => {
    roleState.role = "ADMIN";
    renderCard();

    await screen.findByText("On");
    expect(aiSwitch()).toBeEnabled();
    expect(saveButton()).toBeInTheDocument();
  });

  it("saves the toggled value and updates the badge from the response without refetching", async () => {
    service.updateAi.mockResolvedValue({ enabled: false, who: "everyone" });
    renderCard();
    await screen.findByText("On");

    fireEvent.click(aiSwitch());
    expect(aiSwitch()).not.toBeChecked();
    // The draft alone does not touch the badge.
    expect(screen.getByText("On")).toBeInTheDocument();
    fireEvent.click(saveButton());

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("AI settings saved.")
    );
    expect(service.updateAi).toHaveBeenCalledTimes(1);
    expect(service.updateAi).toHaveBeenCalledWith({
      enabled: false,
      who: "everyone",
    });
    expect(await screen.findByText("Off")).toBeInTheDocument();
    expect(service.getAi).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(saveButton()).toBeDisabled());
  });

  it("saves a changed audience", async () => {
    service.updateAi.mockResolvedValue({ enabled: true, who: "admins" });
    renderCard();
    await screen.findByText("On");

    fireEvent.change(whoSelect(), { target: { value: "admins" } });
    expect(saveButton()).toBeEnabled();
    fireEvent.click(saveButton());

    await waitFor(() =>
      expect(service.updateAi).toHaveBeenCalledWith({
        enabled: true,
        who: "admins",
      })
    );
    await waitFor(() => expect(saveButton()).toBeDisabled());
    expect(whoSelect().value).toBe("admins");
  });

  it("keeps the chosen audience in the draft while AI is switched off", async () => {
    service.updateAi.mockResolvedValue({ enabled: false, who: "admins" });
    renderCard();
    await screen.findByText("On");

    fireEvent.change(whoSelect(), { target: { value: "admins" } });
    fireEvent.click(aiSwitch());
    expect(screen.queryByRole("combobox")).toBeNull();
    fireEvent.click(saveButton());

    await waitFor(() =>
      expect(service.updateAi).toHaveBeenCalledWith({
        enabled: false,
        who: "admins",
      })
    );
  });

  it("is clean again when the draft is changed back to what is saved", async () => {
    renderCard();
    await screen.findByText("On");

    fireEvent.click(aiSwitch());
    expect(saveButton()).toBeEnabled();
    fireEvent.click(aiSwitch());
    expect(saveButton()).toBeDisabled();
  });

  it("disables the controls and shows Saving while the save is in flight", async () => {
    let finish: (v: unknown) => void = () => undefined;
    service.updateAi.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      })
    );
    renderCard();
    await screen.findByText("On");

    fireEvent.click(aiSwitch());
    fireEvent.click(saveButton());

    const saving = await screen.findByRole("button", { name: "Saving…" });
    expect(saving).toBeDisabled();
    expect(aiSwitch()).toBeDisabled();

    finish({ enabled: false, who: "everyone" });
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
  });

  it("toasts the server's message and keeps the draft and the badge when the save is rejected", async () => {
    service.updateAi.mockRejectedValue(new Error("Only owners can do that"));
    renderCard();
    await screen.findByText("On");

    fireEvent.click(aiSwitch());
    fireEvent.click(saveButton());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Only owners can do that")
    );
    expect(toast.success).not.toHaveBeenCalled();
    // No cache write: the badge still shows what is saved, the draft survives.
    expect(screen.getByText("On")).toBeInTheDocument();
    expect(aiSwitch()).not.toBeChecked();
    expect(saveButton()).toBeEnabled();
    expect(service.getAi).toHaveBeenCalledTimes(1);
  });

  it("uses a generic toast when the rejection is not an Error", async () => {
    service.updateAi.mockRejectedValue("nope");
    renderCard();
    await screen.findByText("On");

    fireEvent.click(aiSwitch());
    fireEvent.click(saveButton());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Couldn't save the AI settings.")
    );
  });
});
