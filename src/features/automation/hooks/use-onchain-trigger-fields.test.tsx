import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useOnchainTriggerFields } from "./use-onchain-trigger-fields";

const getContractEvents = vi.fn();
vi.mock("@/automation/automation.service", () => ({
  automationService: {
    getContractEvents: (...a: unknown[]) => getContractEvents(...a),
  },
}));

const setup = (nodeData: Record<string, unknown>, over = {}) => {
  const onChange = vi.fn();
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const view = renderHook(
    () =>
      useOnchainTriggerFields({
        nodeData,
        onChange,
        schemaType: "large_transfer",
        hasImpliedEvent: false,
        eventDefinitionByValue: new Map(),
        ...over,
      }),
    { wrapper }
  );
  return { ...view, onChange, client };
};

beforeEach(() => {
  getContractEvents.mockReset();
  getContractEvents.mockResolvedValue({ events: [], source: "live" });
});

describe("useOnchainTriggerFields", () => {
  it("does not fetch without a contract", () => {
    const { result } = setup({});
    expect(getContractEvents).not.toHaveBeenCalled();
    expect(result.current.contractAddress).toBe("");
    expect(result.current.resolvedChain).toBe("eth-mainnet");
    expect(result.current.interfaceWouldHelp).toBe(false);
  });

  it("resolves events, option topic0 and offers the interface when none are read", async () => {
    getContractEvents.mockResolvedValue({
      events: [{ value: "T", label: "T", topic0: "0x1" }],
      source: "live",
    });
    const { result, onChange } = setup({ contractAddress: "0xa" });
    await waitFor(() =>
      expect(result.current.contractEventOptions).toHaveLength(1)
    );
    act(() => result.current.selectEvent("T"));
    expect(onChange).toHaveBeenCalledWith({ event: "T", topic0: "0x1" });
    expect(result.current.interfaceWouldHelp).toBe(false);
  });

  it("treats a rejected lookup as no events and offers the interface", async () => {
    getContractEvents.mockRejectedValue(new Error("boom"));
    const { result } = setup({ contractAddress: "0xa" });
    await waitFor(() => expect(result.current.isFetching).toBe(false));
    expect(result.current.contractEventOptions).toEqual([]);
    expect(result.current.suggestions).toEqual([]);
    expect(result.current.interfaceWouldHelp).toBe(true);
  });

  it("keeps the typed amount as a draft and commits the base-unit filter", () => {
    const { result, onChange } = setup({ amountDecimals: 6 });
    act(() => result.current.setThreshold("1.", 6));
    expect(result.current.amountText).toBe("1.");
    expect(onChange).toHaveBeenCalledWith({
      amountDecimals: 6,
      filters: [{ path: "value", operator: "gte", value: "1000000" }],
    });
  });

  it("shows unknown (empty) for invalid stored decimals and keeps a real 0", () => {
    expect(setup({ amountDecimals: 99 }).result.current.decimals).toBeNull();
    expect(setup({ amountDecimals: 99 }).result.current.amountText).toBe("");
    expect(setup({ amountDecimals: 0 }).result.current.decimals).toBe(0);
  });

  it("toggles the interface dialog and invalidates contract events on submit", async () => {
    const { result, client } = setup({});
    const spy = vi.spyOn(client, "invalidateQueries");
    act(() => result.current.setInterfaceDialogOpen(true));
    expect(result.current.interfaceDialogOpen).toBe(true);
    act(() => result.current.onInterfaceSubmitted());
    expect(spy).toHaveBeenCalledWith({
      queryKey: ["automations", "builder", "contract-events"],
    });
    act(() => result.current.setInterfaceDialogOpen(false));
    expect(result.current.interfaceDialogOpen).toBe(false);
  });

  it("only reports a Solana verdict on a Solana chain", () => {
    const svm = { supported: false, reason: "no" } as const;
    expect(setup({}, { svm }).result.current.svmVerdict).toBeNull();
    const s = setup({ chain: "solana-mainnet" }, { svm });
    expect(s.result.current.svmVerdict).toEqual(svm);
    expect(s.result.current.isSolana).toBe(true);
  });
});
