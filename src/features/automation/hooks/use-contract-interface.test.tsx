import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { automationService } from "../automation.service";
import { useContractInterface } from "./use-contract-interface";

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("../automation.service", () => ({
  automationService: { submitContractInterface: vi.fn() },
}));
const submit = vi.mocked(automationService.submitContractInterface);

const ABI = JSON.stringify([{ type: "event", name: "Transfer" }]);

const setup = (chain = "base") => {
  const onOpenChange = vi.fn();
  const onSubmitted = vi.fn();
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const hook = renderHook(
    () =>
      useContractInterface({
        chain,
        address: "0xabc",
        organizationId: "org1",
        onOpenChange,
        onSubmitted,
      }),
    { wrapper }
  );
  return { ...hook, onOpenChange, onSubmitted };
};

beforeEach(() => {
  submit.mockReset();
  vi.mocked(toast.error).mockReset();
  vi.mocked(toast.success).mockReset();
});

describe("useContractInterface", () => {
  it("starts empty and picks the family from the chain", () => {
    expect(setup().result.current).toMatchObject({
      family: "evm",
      check: { state: "empty" },
    });
    expect(setup("solana").result.current.family).toBe("solana");
  });

  it("submits the approved value, then closes, clears and tells the parent", async () => {
    submit.mockResolvedValue({ events: [{}] } as never);
    const { result, onOpenChange, onSubmitted } = setup();
    act(() => result.current.setText(ABI));
    act(() => result.current.save());
    await waitFor(() => expect(onSubmitted).toHaveBeenCalled());
    expect(submit).toHaveBeenCalledWith(
      {
        chain: "base",
        address: "0xabc",
        artifact: [{ type: "event", name: "Transfer" }],
        family: "evm",
      },
      "org1"
    );
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(result.current.text).toBe("");
    expect(toast.success).toHaveBeenCalled();
  });

  it("keeps the text and toasts when the save rejects", async () => {
    submit.mockRejectedValue(new Error("Nope"));
    const { result, onOpenChange } = setup();
    act(() => result.current.setText(ABI));
    act(() => result.current.save());
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Nope"));
    expect(result.current.text).toBe(ABI);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("uses a generic message for a non-Error rejection", async () => {
    submit.mockRejectedValue("x");
    const { result } = setup();
    act(() => result.current.save());
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Could not save that interface")
    );
  });

  it("formats a valid paste in place and leaves an invalid one alone", () => {
    const { result } = setup();
    act(() => result.current.setText("not json"));
    act(() => result.current.format());
    expect(result.current.text).toBe("not json");
    act(() => result.current.setText(ABI));
    act(() => result.current.format());
    expect(result.current.text).toBe(JSON.stringify(JSON.parse(ABI), null, 2));
  });
});
