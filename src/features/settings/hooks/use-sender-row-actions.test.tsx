import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useSenderRowActions } from "./use-sender-row-actions";

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));
const api = vi.hoisted(() => ({
  setDefaultSenderIdentity: vi.fn(),
  recheckSenderIdentity: vi.fn(),
  deleteSenderIdentity: vi.fn(),
}));
vi.mock("@/settings/sender-identities-identities.service", () => ({
  senderIdentitiesIdentitiesService: api,
}));

function setup(orgId: string | null = "org_1") {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  const invalidate = vi.spyOn(client, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return {
    ...renderHook(() => useSenderRowActions(orgId), { wrapper }),
    invalidate,
  };
}

beforeEach(() => vi.clearAllMocks());

describe("useSenderRowActions", () => {
  it.each([
    ["makeDefault", "setDefaultSenderIdentity", "Default sender updated"],
    ["recheck", "recheckSenderIdentity", "Recheck started"],
    ["remove", "deleteSenderIdentity", "Sender removed"],
  ] as const)(
    "%s calls the service, refreshes and toasts",
    async (action, method, message) => {
      api[method].mockResolvedValue({});
      const { result, invalidate } = setup();

      act(() => result.current[action]("s1"));

      await waitFor(() => expect(toast.success).toHaveBeenCalledWith(message));
      expect(api[method]).toHaveBeenCalledWith("s1", "org_1");
      expect(invalidate).toHaveBeenCalledTimes(1);
    }
  );

  it.each([
    ["makeDefault", "setDefaultSenderIdentity", "Failed to set default"],
    ["recheck", "recheckSenderIdentity", "Failed to recheck"],
    ["remove", "deleteSenderIdentity", "Failed to remove sender"],
  ] as const)(
    "%s toasts an Error's message, or a generic one",
    async (action, method, fallback) => {
      api[method].mockRejectedValueOnce(new Error("Forbidden"));
      const { result, invalidate } = setup();

      act(() => result.current[action]("s1"));
      await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith("Forbidden")
      );
      expect(invalidate).not.toHaveBeenCalled();

      api[method].mockRejectedValueOnce("nope");
      act(() => result.current[action]("s1"));
      await waitFor(() => expect(toast.error).toHaveBeenCalledWith(fallback));
      expect(toast.success).not.toHaveBeenCalled();
    }
  );

  it("passes no org id when there is none", async () => {
    api.deleteSenderIdentity.mockResolvedValue({});
    const { result } = setup(null);

    act(() => result.current.remove("s1"));

    await waitFor(() =>
      expect(api.deleteSenderIdentity).toHaveBeenCalledWith("s1", undefined)
    );
  });

  it("reports each action pending while in flight", async () => {
    api.recheckSenderIdentity.mockReturnValue(new Promise(() => undefined));
    const { result } = setup();

    act(() => result.current.recheck("s1"));

    await waitFor(() => expect(result.current.recheckPending).toBe(true));
    expect(result.current.makeDefaultPending).toBe(false);
    expect(result.current.removePending).toBe(false);
  });
});
