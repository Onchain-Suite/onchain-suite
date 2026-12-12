import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@/lib/api-client";

import { useTeamRowActions } from "./use-team-row-actions";
import { accountKeys } from "@/settings/account.queries";
import type * as MembersService from "@/settings/organization-members.service";

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));
vi.mock("@/lib/api-client", () => ({ apiClient: { delete: vi.fn() } }));
const members = vi.hoisted(() => ({
  updateMember: vi.fn(),
  removeMember: vi.fn(),
  resendInvite: vi.fn(),
}));
vi.mock("@/settings/organization-members.service", async (importOriginal) => ({
  ...(await importOriginal<typeof MembersService>()),
  organizationMembersService: members,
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
    ...renderHook(() => useTeamRowActions(orgId), { wrapper }),
    invalidate,
  };
}

beforeEach(() => vi.clearAllMocks());

describe("useTeamRowActions", () => {
  it("changes a role, refreshes roster and seats and toasts", async () => {
    members.updateMember.mockResolvedValue({});
    const { result, invalidate } = setup();

    act(() => result.current.changeRole({ userId: "u2", role: "ADMIN" }));

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Role updated")
    );
    expect(members.updateMember).toHaveBeenCalledWith("org_1", "u2", {
      role: "ADMIN",
    });
    expect(invalidate).toHaveBeenCalledTimes(2);
  });

  it("toasts the message, and refreshes nothing, when a role change fails", async () => {
    members.updateMember.mockRejectedValue(new Error("Owners cannot change"));
    const { result, invalidate } = setup();

    act(() => result.current.changeRole({ userId: "u2", role: "VIEWER" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Owners cannot change")
    );
    expect(invalidate).not.toHaveBeenCalled();
  });

  it("removes a member, and disables removing while in flight", async () => {
    let finish: (value: unknown) => void = () => undefined;
    members.removeMember.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      })
    );
    const { result } = setup();

    act(() => result.current.removeMember("u2"));
    await waitFor(() => expect(result.current.removing).toBe(true));
    act(() => finish({}));

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Member removed")
    );
    expect(members.removeMember).toHaveBeenCalledWith("org_1", "u2");
    await waitFor(() => expect(result.current.removing).toBe(false));
  });

  it("uses a generic message when removal fails without an Error", async () => {
    members.removeMember.mockRejectedValue(undefined);
    const { result } = setup();

    act(() => result.current.removeMember("u2"));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Failed to remove member")
    );
  });

  it("resends an invite, then re-reads the roster", async () => {
    members.resendInvite.mockResolvedValue({});
    const { result, invalidate } = setup();

    act(() => result.current.resendInvite("inv1"));

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Invite resent")
    );
    expect(members.resendInvite).toHaveBeenCalledWith("org_1", "inv1");
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: accountKeys.members("org_1"),
    });
  });

  it("toasts the message when a resend fails", async () => {
    members.resendInvite.mockRejectedValue(new Error("5 per minute"));
    const { result } = setup();

    act(() => result.current.resendInvite("inv1"));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("5 per minute")
    );
  });

  it("cancels an invite through the org-scoped endpoint and refreshes", async () => {
    vi.mocked(apiClient.delete).mockResolvedValue({});
    const { result, invalidate } = setup();

    act(() => result.current.cancelInvite("inv1"));

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Invite cancelled")
    );
    expect(apiClient.delete).toHaveBeenCalledWith(
      "/organizations/org_1/invites/inv1",
      { headers: { "x-org-id": "org_1" } }
    );
    expect(invalidate).toHaveBeenCalledTimes(2);
  });

  it("keeps the invite and toasts when cancelling fails", async () => {
    vi.mocked(apiClient.delete).mockRejectedValue(new Error("Not found"));
    const { result, invalidate } = setup();

    act(() => result.current.cancelInvite("inv1"));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Not found"));
    expect(invalidate).not.toHaveBeenCalled();
  });

  it("refuses role, remove, resend and cancel without an organization", async () => {
    const { result } = setup(null);

    act(() => result.current.changeRole({ userId: "u2", role: "ADMIN" }));
    act(() => result.current.removeMember("u2"));
    act(() => result.current.resendInvite("inv1"));
    act(() => result.current.cancelInvite("inv1"));

    await waitFor(() => expect(toast.error).toHaveBeenCalledTimes(4));
    expect(toast.error).toHaveBeenCalledWith("No organization selected");
    expect(members.updateMember).not.toHaveBeenCalled();
    expect(members.removeMember).not.toHaveBeenCalled();
    expect(members.resendInvite).not.toHaveBeenCalled();
    expect(apiClient.delete).not.toHaveBeenCalled();
  });

  it("calls the per-call onSuccess only when a removal or cancel succeeds", async () => {
    members.removeMember.mockResolvedValue({});
    vi.mocked(apiClient.delete).mockRejectedValue(new Error("Not found"));
    const { result } = setup();
    const removed = vi.fn();
    const cancelled = vi.fn();

    act(() => result.current.removeMember("u2", { onSuccess: removed }));
    act(() => result.current.cancelInvite("inv1", { onSuccess: cancelled }));

    await waitFor(() => expect(removed).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Not found"));
    expect(cancelled).not.toHaveBeenCalled();
  });
});
