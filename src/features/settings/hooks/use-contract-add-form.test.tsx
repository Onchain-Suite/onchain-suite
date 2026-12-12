import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useContractAddForm } from "./use-contract-add-form";
import { projectSettingsService } from "@/settings/project-settings.service";
import type { ProjectSettingsFormData } from "@/settings/types/project-settings";
import { EMPTY_CONTRACT_DRAFT } from "@/settings/utils/contract-rows";

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

const save = vi.spyOn(projectSettingsService, "saveProjectSettings");

const settings: ProjectSettingsFormData = {
  name: "Acme",
  email: "",
  phone: "",
  taxId: "",
  address: "",
  timezone: "UTC",
  tokenTicker: "",
  primaryChains: [],
  contractAddresses: [{ chain: "eth-mainnet", address: "0xabc" }],
  treasuryWallets: [],
  teamWallets: [],
};

/** `null` means the settings never loaded. */
function setup(current: ProjectSettingsFormData | null = settings) {
  const onAdded = vi.fn();
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const hook = renderHook(
    () =>
      useContractAddForm({
        organizationId: "org_1",
        settings: current ?? undefined,
        onAdded,
      }),
    { wrapper }
  );
  return { ...hook, onAdded };
}

const fill = (
  result: { current: ReturnType<typeof useContractAddForm> },
  values: Partial<Record<"chain" | "address" | "label" | "feeRate", string>>
) => {
  for (const [field, value] of Object.entries(values)) {
    act(() =>
      result.current.setField(
        field as "chain" | "address" | "label" | "feeRate",
        value
      )
    );
  }
};

beforeEach(() => {
  vi.clearAllMocks();
  save.mockImplementation(async (values) => values);
});

describe("useContractAddForm", () => {
  it("opens and closes, clearing the typed text and fee error on close", () => {
    const { result } = setup();
    act(() => result.current.open());
    fill(result, { address: "0xnew" });
    act(() => result.current.close());

    expect(result.current.adding).toBe(false);
    expect(result.current.draft).toEqual(EMPTY_CONTRACT_DRAFT);
    expect(result.current.feeError).toBeUndefined();
  });

  it("appends the new contract, caches the saved settings, resets and reports it", async () => {
    const { result, onAdded } = setup();
    act(() => result.current.open());
    fill(result, { chain: "base-mainnet", address: " 0xnew ", feeRate: "0" });

    act(() => result.current.submit());

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Contract added")
    );
    expect(save).toHaveBeenCalledWith(
      {
        ...settings,
        contractAddresses: [
          { chain: "eth-mainnet", address: "0xabc" },
          {
            chain: "base-mainnet",
            address: "0xnew",
            label: undefined,
            feeBps: 0,
          },
        ],
      },
      "org_1"
    );
    expect(onAdded).toHaveBeenCalledTimes(1);
    expect(result.current.adding).toBe(false);
    expect(result.current.draft.address).toBe("");
  });

  it.each([
    [{ address: "0x1" }, "Select a chain"],
    [{ chain: "eth-mainnet", address: "  " }, "Enter a contract address"],
  ])("refuses %j with %j and saves nothing", async (values, message) => {
    const { result, onAdded } = setup();
    fill(result, values);

    act(() => result.current.submit());

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(message));
    expect(save).not.toHaveBeenCalled();
    expect(onAdded).not.toHaveBeenCalled();
    expect(result.current.feeError).toBeUndefined();
  });

  it("shows a fee error under the field, and clears it when the fee is typed", async () => {
    const { result } = setup();
    fill(result, { chain: "eth-mainnet", address: "0x1", feeRate: "abc" });

    act(() => result.current.submit());

    await waitFor(() =>
      expect(result.current.feeError).toBe("Enter a number between 0 and 100")
    );
    expect(toast.error).toHaveBeenCalledWith(
      "Enter a number between 0 and 100"
    );
    expect(save).not.toHaveBeenCalled();

    fill(result, { feeRate: "1" });
    expect(result.current.feeError).toBeUndefined();
  });

  it("keeps the form and toasts the message when the save fails", async () => {
    save.mockRejectedValue(new Error("Unsupported chains: x"));
    const { result, onAdded } = setup();
    act(() => result.current.open());
    fill(result, { chain: "eth-mainnet", address: "0x1" });

    act(() => result.current.submit());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Unsupported chains: x")
    );
    expect(onAdded).not.toHaveBeenCalled();
    expect(result.current.adding).toBe(true);
    expect(result.current.draft.address).toBe("0x1");
  });

  it("uses a generic message for a non-Error failure", async () => {
    save.mockRejectedValue("nope");
    const { result } = setup();
    fill(result, { chain: "eth-mainnet", address: "0x1" });

    act(() => result.current.submit());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Failed to add contract")
    );
  });

  it("cannot add when the settings never loaded", async () => {
    const { result } = setup(null);
    fill(result, { chain: "eth-mainnet", address: "0x1" });

    act(() => result.current.submit());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Project settings not loaded yet"
      )
    );
    expect(save).not.toHaveBeenCalled();
  });
});
