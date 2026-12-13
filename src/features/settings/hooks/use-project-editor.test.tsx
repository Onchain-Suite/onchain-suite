import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useProjectEditor } from "./use-project-editor";
import { projectSettingsService } from "@/settings/project-settings.service";
import type { ProjectSettingsFormData } from "@/settings/types/project-settings";

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

const save = vi.spyOn(projectSettingsService, "saveProjectSettings");

const settings: ProjectSettingsFormData = {
  name: "Acme",
  email: "a@b.co",
  phone: "",
  taxId: "",
  address: "1 Main St",
  timezone: "UTC",
  tokenTicker: "ACME",
  primaryChains: ["eth-mainnet"],
  contractAddresses: [],
  treasuryWallets: [],
  teamWallets: [],
};

/** `null` means the settings never loaded. */
function setup(current: ProjectSettingsFormData | null = settings) {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(
    ({ s }) => useProjectEditor({ organizationId: "org_1", settings: s }),
    { wrapper, initialProps: { s: current ?? undefined } }
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  save.mockImplementation(async (values) => values);
});

describe("useProjectEditor", () => {
  it("starts out of edit mode with the form seeded from the settings", () => {
    const { result } = setup();
    expect(result.current.editing).toBe(false);
    expect(result.current.form).toEqual({
      name: "Acme",
      tokenTicker: "ACME",
      email: "a@b.co",
      address: "1 Main St",
      primaryChains: ["eth-mainnet"],
    });
  });

  it("toggles chains on and off and edits text fields", () => {
    const { result } = setup();
    act(() => result.current.toggleChain("base-mainnet"));
    expect(result.current.form.primaryChains).toEqual([
      "eth-mainnet",
      "base-mainnet",
    ]);
    act(() => result.current.toggleChain("eth-mainnet"));
    expect(result.current.form.primaryChains).toEqual(["base-mainnet"]);
    act(() => result.current.setField("name", "New"));
    expect(result.current.form.name).toBe("New");
  });

  it("cancel drops the edits and leaves edit mode", () => {
    const { result } = setup();
    act(() => result.current.startEditing());
    act(() => result.current.setField("name", "Changed"));

    act(() => result.current.cancel());

    expect(result.current.editing).toBe(false);
    expect(result.current.form.name).toBe("Acme");
  });

  it("saves the trimmed form over the loaded settings, then leaves edit mode", async () => {
    const { result } = setup();
    act(() => result.current.startEditing());
    act(() => result.current.setField("name", "  New Name "));
    act(() => result.current.setField("address", "  "));

    act(() => result.current.save());

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Project settings saved")
    );
    expect(save).toHaveBeenCalledWith(
      { ...settings, name: "New Name", address: "" },
      "org_1"
    );
    expect(result.current.editing).toBe(false);
  });

  it("stays in edit mode and toasts the message when the save fails", async () => {
    save.mockRejectedValue(new Error("Unsupported chains"));
    const { result } = setup();
    act(() => result.current.startEditing());

    act(() => result.current.save());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Unsupported chains")
    );
    expect(result.current.editing).toBe(true);
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("uses a generic message for a non-Error failure", async () => {
    save.mockRejectedValue("nope");
    const { result } = setup();

    act(() => result.current.save());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Failed to save settings")
    );
  });

  it("cannot save settings that never loaded", async () => {
    const { result } = setup(null);
    expect(result.current.form.name).toBe("");

    act(() => result.current.save());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Project settings not loaded yet"
      )
    );
    expect(save).not.toHaveBeenCalled();
  });

  // Changed on purpose (was: "starts the form over when a new copy of the
  // settings arrives", which expected the edit "Edited" to become "Fresh"): a
  // refetch must not discard the user's edits.
  it("keeps the user's edits when a new copy of the settings arrives", () => {
    const { result, rerender } = setup();
    act(() => result.current.setField("name", "Edited"));

    rerender({ s: { ...settings, name: "Fresh", tokenTicker: "NEW" } });

    expect(result.current.form.name).toBe("Edited");
    expect(result.current.form.tokenTicker).toBe("NEW");
  });

  it("follows a new copy of the settings while nothing is edited", () => {
    const { result, rerender } = setup();

    rerender({ s: { ...settings, name: "Fresh" } });

    expect(result.current.form.name).toBe("Fresh");
  });
});
