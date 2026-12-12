import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useSenderAddForm } from "./use-sender-add-form";

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));
const api = vi.hoisted(() => ({ createSenderIdentity: vi.fn() }));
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
    ...renderHook(() => useSenderAddForm(orgId), { wrapper }),
    invalidate,
  };
}

beforeEach(() => vi.clearAllMocks());

describe("useSenderAddForm", () => {
  it("opens and closes, keeping the typed text across a close", () => {
    const { result } = setup();
    act(() => result.current.open());
    act(() => result.current.setEmail("a@b.co"));
    act(() => result.current.setName("Ann"));
    act(() => result.current.close());

    expect(result.current.adding).toBe(false);
    expect(result.current.draft).toEqual({ email: "a@b.co", name: "Ann" });
  });

  it("creates the sender with a trimmed lower-cased email, refreshes, resets and closes", async () => {
    api.createSenderIdentity.mockResolvedValue({});
    const { result, invalidate } = setup();
    act(() => result.current.open());
    act(() => result.current.setEmail(" Hello@Acme.XYZ "));
    act(() => result.current.setName(" Ann "));

    act(() => result.current.submit());

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Sender added")
    );
    expect(api.createSenderIdentity).toHaveBeenCalledWith(
      { email: "hello@acme.xyz", name: "Ann" },
      "org_1"
    );
    expect(invalidate).toHaveBeenCalledTimes(1);
    expect(result.current.adding).toBe(false);
    expect(result.current.draft).toEqual({ email: "", name: "" });
  });

  it("leaves the name off when it is blank, and passes no org id without one", async () => {
    api.createSenderIdentity.mockResolvedValue({});
    const { result } = setup(null);
    act(() => result.current.setEmail("hello@acme.xyz"));
    act(() => result.current.setName("   "));

    act(() => result.current.submit());

    await waitFor(() => expect(api.createSenderIdentity).toHaveBeenCalled());
    expect(api.createSenderIdentity).toHaveBeenCalledWith(
      { email: "hello@acme.xyz", name: undefined },
      undefined
    );
  });

  it.each(["", "a@b", "nope"])(
    "refuses %j without calling the service",
    async (email) => {
      const { result } = setup();
      act(() => result.current.setEmail(email));

      act(() => result.current.submit());

      await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith(
          "Enter a valid email on a verified domain"
        )
      );
      expect(api.createSenderIdentity).not.toHaveBeenCalled();
    }
  );

  it("keeps the form open and toasts the message when creating fails", async () => {
    api.createSenderIdentity.mockRejectedValue(
      new Error("Domain not verified")
    );
    const { result, invalidate } = setup();
    act(() => result.current.open());
    act(() => result.current.setEmail("a@b.co"));

    act(() => result.current.submit());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Domain not verified")
    );
    expect(invalidate).not.toHaveBeenCalled();
    expect(result.current.adding).toBe(true);
    expect(result.current.draft.email).toBe("a@b.co");
  });

  it("uses a generic message for a non-Error failure", async () => {
    api.createSenderIdentity.mockRejectedValue("nope");
    const { result } = setup();
    act(() => result.current.setEmail("a@b.co"));

    act(() => result.current.submit());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Failed to add sender")
    );
  });
});
