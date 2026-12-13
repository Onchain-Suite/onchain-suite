import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useSenderRename } from "./use-sender-rename";
import { campaignKeys } from "@/campaigns";
import type { SenderIdentity } from "@/settings/contracts";

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));
const api = vi.hoisted(() => ({ renameSenderIdentity: vi.fn() }));
vi.mock("@/settings/sender-identities-identities.service", () => ({
  senderIdentitiesIdentitiesService: api,
}));

const sender = (over: Partial<SenderIdentity> = {}): SenderIdentity => ({
  id: "s1",
  email: "s1@acme.xyz",
  name: "Sender One",
  domain: "acme.xyz",
  dkim: true,
  spf: true,
  status: "verified",
  isDefault: false,
  ...over,
});

function setup() {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  const invalidate = vi.spyOn(client, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return {
    ...renderHook(() => useSenderRename("org_1"), { wrapper }),
    invalidate,
  };
}

beforeEach(() => vi.clearAllMocks());

describe("useSenderRename", () => {
  it("renames nothing until started, and submitting does nothing", () => {
    const { result } = setup();
    expect(result.current.renaming).toBeNull();

    act(() => result.current.controls.submit());

    expect(api.renameSenderIdentity).not.toHaveBeenCalled();
  });

  it("starts from the sender's name, tracks edits and cancels", () => {
    const { result } = setup();

    act(() => result.current.controls.start(sender()));
    expect(result.current.renaming).toEqual({ id: "s1", name: "Sender One" });

    act(() => result.current.controls.change("s1", "New"));
    expect(result.current.renaming).toEqual({ id: "s1", name: "New" });

    act(() => result.current.controls.cancel());
    expect(result.current.renaming).toBeNull();
  });

  it("starting another row replaces the first", () => {
    const { result } = setup();
    act(() => result.current.controls.start(sender()));
    act(() => result.current.controls.start(sender({ id: "s2", name: "Two" })));
    expect(result.current.renaming).toEqual({ id: "s2", name: "Two" });
  });

  it("saves, refreshes senders and campaigns, and closes", async () => {
    api.renameSenderIdentity.mockResolvedValue({});
    const { result, invalidate } = setup();
    act(() => result.current.controls.start(sender()));
    act(() => result.current.controls.change("s1", "New name"));

    act(() => result.current.controls.submit());

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Sender name updated")
    );
    expect(api.renameSenderIdentity).toHaveBeenCalledWith(
      "s1",
      "New name",
      "org_1"
    );
    expect(invalidate).toHaveBeenCalledWith({ queryKey: campaignKeys.all });
    expect(result.current.renaming).toBeNull();
  });

  it("keeps the row open and toasts the message when renaming fails", async () => {
    api.renameSenderIdentity.mockRejectedValue(new Error("Name too long"));
    const { result, invalidate } = setup();
    act(() => result.current.controls.start(sender()));

    act(() => result.current.controls.submit());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Name too long")
    );
    expect(invalidate).not.toHaveBeenCalled();
    expect(result.current.renaming).not.toBeNull();
  });

  it("uses a generic message for a non-Error failure", async () => {
    api.renameSenderIdentity.mockRejectedValue("nope");
    const { result } = setup();
    act(() => result.current.controls.start(sender()));

    act(() => result.current.controls.submit());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Failed to rename sender")
    );
  });

  it("reports pending while saving, and keeps its handlers stable", async () => {
    api.renameSenderIdentity.mockReturnValue(new Promise(() => undefined));
    const { result } = setup();
    const { start, change } = result.current.controls;
    act(() => result.current.controls.start(sender()));

    act(() => result.current.controls.submit());

    await waitFor(() => expect(result.current.controls.pending).toBe(true));
    expect(result.current.controls.start).toBe(start);
    expect(result.current.controls.change).toBe(change);
  });
});
