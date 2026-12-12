import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useHostedRedirectMutation } from "./use-hosted-redirect-mutation";

const toast = vi.hoisted(() => ({ error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

const assign = vi.fn();

function setup(mutationFn: () => Promise<{ url?: string | null }>) {
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(
    () =>
      useHostedRedirectMutation({
        mutationFn,
        missingUrlMessage: "no url",
        errorFallback: "fallback",
      }),
    { wrapper }
  );
}

describe("useHostedRedirectMutation", () => {
  beforeEach(() => {
    assign.mockClear();
    toast.error.mockClear();
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { origin: "https://app.test", assign },
    });
  });

  it("sends the browser to the URL the backend returned", async () => {
    const { result } = setup(async () => ({ url: "https://stripe.test/x" }));
    act(() => result.current.mutate());
    await waitFor(() =>
      expect(assign).toHaveBeenCalledWith("https://stripe.test/x")
    );
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("says so, and goes nowhere, when no URL came back", async () => {
    for (const url of [undefined, null, ""]) {
      toast.error.mockClear();
      const { result } = setup(async () => ({ url }));
      act(() => result.current.mutate());
      await waitFor(() => expect(toast.error).toHaveBeenCalledWith("no url"));
    }
    expect(assign).not.toHaveBeenCalled();
  });

  it("shows an Error's own message", async () => {
    const { result } = setup(() => Promise.reject(new Error("refused")));
    act(() => result.current.mutate());
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("refused"));
    expect(assign).not.toHaveBeenCalled();
  });

  it("uses the fallback for a rejection that is not an Error", async () => {
    const { result } = setup(() => Promise.reject("nope"));
    act(() => result.current.mutate());
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("fallback"));
  });
});
