import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@/lib/api-client";

import PrivacyIdentitySettings from "./privacy";
import { audienceKeys } from "@/audience";
import { projectSettingsKeys } from "@/settings/project-settings.service";

vi.mock("@/lib/api-client", () => ({
  apiClient: { get: vi.fn(), put: vi.fn() },
}));

vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({
    organizationId: "org_1",
    orgHeaders: undefined,
    session: null,
  }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const mockedGet = vi.mocked(apiClient.get);
const mockedPut = vi.mocked(apiClient.put);

const REVEAL_LABEL = "Reveal contact emails in the dashboard";

const settingsBody = (revealContactEmails?: boolean) => ({
  data: {
    data: {
      name: "Acme",
      ...(revealContactEmails === undefined ? {} : { revealContactEmails }),
    },
  },
});

const renderPrivacy = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const invalidate = vi.spyOn(queryClient, "invalidateQueries");
  render(
    <QueryClientProvider client={queryClient}>
      <PrivacyIdentitySettings />
    </QueryClientProvider>
  );
  return { queryClient, invalidate };
};

const toggle = () => screen.getByRole("switch", { name: REVEAL_LABEL });

describe("PrivacyIdentitySettings", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedGet.mockResolvedValue(settingsBody(true));
    mockedPut.mockResolvedValue(settingsBody(false));
  });

  it("renders the static privacy, retention and consent cards", () => {
    renderPrivacy();

    expect(screen.getByText("Contact email visibility")).toBeInTheDocument();
    expect(screen.getByText("Zero-knowledge identity")).toBeInTheDocument();
    expect(screen.getByText("ZK-verified")).toBeInTheDocument();
    expect(screen.getByText("Data & retention")).toBeInTheDocument();
    expect(screen.getByText("Until opt-out")).toBeInTheDocument();
    expect(screen.getByText("Compliant")).toBeInTheDocument();
    expect(
      screen.getByText(/aren't configurable in-app yet/)
    ).toBeInTheDocument();
    expect(screen.getByText("Email, X, Farcaster")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("is disabled while the setting loads, then shows the saved value", async () => {
    renderPrivacy();
    expect(toggle()).toBeDisabled();
    expect(toggle()).toHaveAttribute("aria-busy", "true");
    // Unknown is never shown as ON.
    expect(toggle()).not.toBeChecked();

    await waitFor(() => expect(toggle()).toBeEnabled());
    expect(toggle()).toBeChecked();
    expect(toggle()).not.toHaveAttribute("aria-busy");
    expect(mockedGet).toHaveBeenCalledWith(
      "/organization/project-settings",
      expect.objectContaining({
        headers: expect.objectContaining({ "x-org-id": "org_1" }),
      })
    );
  });

  it("shows contact emails as hidden when the saved value is false", async () => {
    mockedGet.mockResolvedValue(settingsBody(false));
    renderPrivacy();

    await waitFor(() => expect(toggle()).toBeEnabled());
    expect(toggle()).not.toBeChecked();
  });

  it("treats an unknown (missing) value as shown", async () => {
    mockedGet.mockResolvedValue(settingsBody(undefined));
    renderPrivacy();

    await waitFor(() => expect(toggle()).toBeEnabled());
    expect(toggle()).toBeChecked();
  });

  it("never shows ON when the settings fail to load: disabled, with an error and Retry", async () => {
    // Persistent: the service also tries a legacy endpoint after a failure.
    mockedGet.mockRejectedValue(new Error("boom"));
    renderPrivacy();

    expect(
      await screen.findByText(/Couldn't load the contact email setting\./)
    ).toBeInTheDocument();
    expect(toggle()).toBeDisabled();
    expect(toggle()).not.toBeChecked();
    expect(toast.error).not.toHaveBeenCalled();
    mockedGet.mockResolvedValue(settingsBody(true));

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    await waitFor(() => expect(toggle()).toBeEnabled());
    expect(toggle()).toBeChecked();
    expect(
      screen.queryByText(/Couldn't load the contact email setting\./)
    ).toBeNull();
  });

  it("hides contact emails with a partial PUT, updates the cache and refreshes audience views", async () => {
    const { queryClient, invalidate } = renderPrivacy();
    await waitFor(() => expect(toggle()).toBeEnabled());

    fireEvent.click(toggle());

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        "Contact emails are now hidden."
      )
    );
    expect(mockedPut).toHaveBeenCalledTimes(1);
    expect(mockedPut).toHaveBeenCalledWith(
      "/organization/project-settings",
      { revealContactEmails: false },
      expect.anything()
    );
    expect(invalidate).toHaveBeenCalledWith({ queryKey: audienceKeys.all });
    const cached = queryClient.getQueryData(
      projectSettingsKeys.detail("org_1")
    ) as { name: string; revealContactEmails: boolean };
    expect(cached.revealContactEmails).toBe(false);
    expect(cached.name).toBe("Acme");
    await waitFor(() => expect(toggle()).not.toBeChecked());
  });

  it("shows contact emails again and says so", async () => {
    mockedGet.mockResolvedValue(settingsBody(false));
    mockedPut.mockResolvedValue(settingsBody(true));
    renderPrivacy();
    await waitFor(() => expect(toggle()).toBeEnabled());

    fireEvent.click(toggle());

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        "Contact emails are now visible in the dashboard."
      )
    );
    expect(mockedPut).toHaveBeenCalledWith(
      "/organization/project-settings",
      { revealContactEmails: true },
      expect.anything()
    );
    await waitFor(() => expect(toggle()).toBeChecked());
  });

  it("disables the toggle while the save is pending", async () => {
    let resolvePut: (value: unknown) => void = () => undefined;
    mockedPut.mockReturnValue(
      new Promise((resolve) => {
        resolvePut = resolve;
      }) as never
    );
    renderPrivacy();
    await waitFor(() => expect(toggle()).toBeEnabled());

    fireEvent.click(toggle());

    await waitFor(() => expect(toggle()).toBeDisabled());
    expect(toast.success).not.toHaveBeenCalled();

    resolvePut(settingsBody(false));
    await waitFor(() => expect(toggle()).toBeEnabled());
  });

  it("shows the error, keeps the saved value and skips the success toast when the save fails", async () => {
    mockedPut.mockRejectedValue(new Error("Network Error"));
    const { invalidate } = renderPrivacy();
    await waitFor(() => expect(toggle()).toBeEnabled());

    fireEvent.click(toggle());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Network Error")
    );
    expect(toast.success).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
    await waitFor(() => expect(toggle()).toBeEnabled());
    expect(toggle()).toBeChecked();
  });

  it("opens and closes the consent copy dialog", async () => {
    renderPrivacy();

    fireEvent.click(screen.getByRole("button", { name: "View consent copy" }));

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("Consent copy");
    expect(dialog).toHaveTextContent(
      "Shown to a wallet the first time it links a contact channel."
    );
    expect(dialog).toHaveTextContent(
      "By linking your wallet you agree that OnchainSuite may associate this wallet address"
    );
    expect(dialog).toHaveTextContent("You can withdraw consent at any time");

    fireEvent.keyDown(dialog, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});
