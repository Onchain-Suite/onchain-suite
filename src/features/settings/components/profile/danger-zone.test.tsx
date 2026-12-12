import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useOrgSwitcherContextOptional } from "@/layout/components/org-switcher-context";
import { apiClient } from "@/lib/api-client";
import { signOut } from "@/lib/auth-client";

import DangerZone from "./danger-zone";

vi.mock("@/lib/api-client", () => ({
  apiClient: { delete: vi.fn() },
}));

vi.mock("@/lib/auth-client", () => ({
  signOut: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("@/layout/components/org-switcher-context", () => ({
  useOrgSwitcherContextOptional: vi.fn(),
}));

const mockedDelete = vi.mocked(apiClient.delete);
const mockedSignOut = vi.mocked(signOut);
const mockedOrgContext = vi.mocked(useOrgSwitcherContextOptional);

const TRANSFER_COPY =
  "You own a workspace that still has other members. Transfer ownership (Settings → Account → Team members) or remove the members first, then try again.";

const setWorkspaces = (names: Array<string | undefined>) => {
  mockedOrgContext.mockReturnValue({
    organizations: names.map((name, index) => ({ id: `org_${index}`, name })),
  } as never);
};

const renderZone = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <DangerZone />
    </QueryClientProvider>
  );
};

const openDialog = () => {
  fireEvent.click(screen.getByRole("button", { name: "Delete account" }));
  return screen.getByRole("dialog");
};

const typeConfirm = (value: string) => {
  fireEvent.change(screen.getByLabelText(/to confirm/), {
    target: { value },
  });
};

const forever = () => screen.getByRole("button", { name: "Delete forever" });

describe("DangerZone", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedDelete.mockResolvedValue({ data: {} } as never);
    mockedSignOut.mockResolvedValue(undefined);
    setWorkspaces([]);
  });

  it("renders the warning card and no dialog until asked", () => {
    renderZone();

    expect(screen.getByText("Danger zone")).toBeInTheDocument();
    expect(
      screen.getByText(/Deleting your account removes/)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Delete account" })
    ).toBeEnabled();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(mockedDelete).not.toHaveBeenCalled();
  });

  it("opens the confirmation dialog with the delete button disabled", () => {
    renderZone();
    const dialog = openDialog();

    expect(
      within(dialog).getByText("Delete your account?")
    ).toBeInTheDocument();
    expect(forever()).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Keep my account" })
    ).toBeEnabled();
  });

  it("works without an org switcher provider and lists no workspaces", () => {
    mockedOrgContext.mockReturnValue(null);
    renderZone();
    const dialog = openDialog();

    expect(within(dialog).queryByText(/You will lose access to/)).toBeNull();
    expect(within(dialog).queryByRole("list")).toBeNull();
  });

  it("names a single workspace the user will lose access to", () => {
    setWorkspaces(["Acme Labs"]);
    renderZone();
    const dialog = openDialog();

    expect(
      within(dialog).getByText(/You will lose access to\s+this workspace/)
    ).toBeInTheDocument();
    expect(within(dialog).getByText("Acme Labs")).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        /needs each workspace's owner to invite you again/
      )
    ).toBeInTheDocument();
  });

  it("names every workspace with a count, trimming names and skipping blanks", () => {
    setWorkspaces(["  Acme Labs ", "Beta DAO", "   ", undefined]);
    renderZone();
    const dialog = openDialog();

    expect(
      within(dialog).getByText(/all 2 of these workspaces/)
    ).toBeInTheDocument();
    const items = within(dialog).getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual([
      "Acme Labs",
      "Beta DAO",
    ]);
  });

  it("keeps delete disabled for blank, wrong-case or partial confirmation", () => {
    renderZone();
    openDialog();

    for (const value of ["", "delete", "DELET", "DELETE ME", "xDELETE"]) {
      typeConfirm(value);
      expect(forever()).toBeDisabled();
    }
    fireEvent.click(forever());
    expect(mockedDelete).not.toHaveBeenCalled();
  });

  it("enables delete when DELETE is typed, ignoring surrounding spaces", () => {
    renderZone();
    openDialog();

    typeConfirm("  DELETE  ");
    expect(forever()).toBeEnabled();
  });

  it("deletes the account, toasts and signs out after the typed confirmation", async () => {
    renderZone();
    openDialog();
    typeConfirm("DELETE");

    fireEvent.click(forever());

    await waitFor(() => expect(mockedSignOut).toHaveBeenCalledTimes(1));
    expect(mockedDelete).toHaveBeenCalledTimes(1);
    expect(mockedDelete).toHaveBeenCalledWith("/auth/account");
    expect(toast.success).toHaveBeenCalledWith("Your account has been deleted");
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("disables both buttons and shows progress while the delete is pending", async () => {
    let resolveDelete: (value: unknown) => void = () => undefined;
    mockedDelete.mockReturnValue(
      new Promise((resolve) => {
        resolveDelete = resolve;
      }) as never
    );
    renderZone();
    openDialog();
    typeConfirm("DELETE");

    fireEvent.click(forever());

    const pending = await screen.findByRole("button", { name: "Deleting…" });
    expect(pending).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Keep my account" })
    ).toBeDisabled();
    fireEvent.click(pending);
    expect(mockedDelete).toHaveBeenCalledTimes(1);
    expect(mockedSignOut).not.toHaveBeenCalled();

    resolveDelete({ data: {} });
    await waitFor(() => expect(mockedSignOut).toHaveBeenCalledTimes(1));
  });

  it("closes the dialog without calling the API on Keep my account", async () => {
    renderZone();
    openDialog();
    typeConfirm("DELETE");

    fireEvent.click(screen.getByRole("button", { name: "Keep my account" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(mockedDelete).not.toHaveBeenCalled();
    expect(mockedSignOut).not.toHaveBeenCalled();
  });

  it("clears the typed confirmation each time the dialog is reopened", async () => {
    renderZone();
    openDialog();
    typeConfirm("DELETE");
    fireEvent.click(screen.getByRole("button", { name: "Keep my account" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    openDialog();

    expect(screen.getByLabelText(/to confirm/)).toHaveValue("");
    expect(forever()).toBeDisabled();
  });

  it("explains the ownership transfer when the API returns the error code", async () => {
    mockedDelete.mockRejectedValue({
      response: {
        data: { error: { code: "TRANSFER_OWNERSHIP_REQUIRED" } },
      },
    });
    renderZone();
    openDialog();
    typeConfirm("DELETE");

    fireEvent.click(forever());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(TRANSFER_COPY)
    );
    expect(toast.success).not.toHaveBeenCalled();
    expect(mockedSignOut).not.toHaveBeenCalled();
  });

  it("reads a top-level errorCode too", async () => {
    mockedDelete.mockRejectedValue({
      response: { data: { errorCode: "TRANSFER_OWNERSHIP_REQUIRED" } },
    });
    renderZone();
    openDialog();
    typeConfirm("DELETE");

    fireEvent.click(forever());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(TRANSFER_COPY)
    );
  });

  it("explains the ownership transfer when only the error message carries the code", async () => {
    mockedDelete.mockRejectedValue(
      new Error("400 TRANSFER_OWNERSHIP_REQUIRED: owner of shared workspace")
    );
    renderZone();
    openDialog();
    typeConfirm("DELETE");

    fireEvent.click(forever());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(TRANSFER_COPY)
    );
    expect(mockedSignOut).not.toHaveBeenCalled();
  });

  it("shows the error message on a network failure and keeps the dialog usable", async () => {
    mockedDelete.mockRejectedValue(new Error("Network Error"));
    renderZone();
    openDialog();
    typeConfirm("DELETE");

    fireEvent.click(forever());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Network Error")
    );
    expect(toast.success).not.toHaveBeenCalled();
    expect(mockedSignOut).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByLabelText(/to confirm/)).toHaveValue("DELETE");
    expect(forever()).toBeEnabled();
  });

  it("falls back to a generic message when the failure is not an Error", async () => {
    mockedDelete.mockRejectedValue({ response: { data: "nope" } });
    renderZone();
    openDialog();
    typeConfirm("DELETE");

    fireEvent.click(forever());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Failed to delete account")
    );
  });

  it("falls back to the generic message for an unknown error code object", async () => {
    mockedDelete.mockRejectedValue({
      response: { data: { error: { code: 42 } } },
    });
    renderZone();
    openDialog();
    typeConfirm("DELETE");

    fireEvent.click(forever());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Failed to delete account")
    );
  });

  it("reports a failure when signing out after a successful delete throws", async () => {
    mockedSignOut.mockRejectedValue(new Error("sign out failed"));
    renderZone();
    openDialog();
    typeConfirm("DELETE");

    fireEvent.click(forever());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("sign out failed")
    );
    expect(mockedDelete).toHaveBeenCalledTimes(1);
    expect(toast.success).toHaveBeenCalledWith("Your account has been deleted");
  });
});
