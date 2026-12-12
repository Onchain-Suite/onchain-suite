import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useTeamInvite } from "./use-team-invite";
import type * as MembersService from "@/settings/organization-members.service";
import {
  OrganizationMembersError,
  SEATS_FULL_MESSAGE,
} from "@/settings/organization-members.service";

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));
const members = vi.hoisted(() => ({ createInvite: vi.fn() }));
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
  return { ...renderHook(() => useTeamInvite(orgId), { wrapper }), invalidate };
}

beforeEach(() => vi.clearAllMocks());

describe("useTeamInvite", () => {
  it("opens and closes, keeping the typed text across a close", () => {
    const { result } = setup();
    act(() => result.current.open());
    act(() => result.current.setEmail("a@b.co"));
    act(() => result.current.setRole("VIEWER"));
    act(() => result.current.close());

    expect(result.current.inviting).toBe(false);
    expect(result.current.draft).toEqual({ email: "a@b.co", role: "VIEWER" });
  });

  it("sends the trimmed, lower-cased email, refreshes, then resets and closes", async () => {
    members.createInvite.mockResolvedValue({});
    const { result, invalidate } = setup();
    act(() => result.current.open());
    act(() => result.current.setEmail("  New@Acme.XYZ "));

    act(() => result.current.submit());

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Invite sent")
    );
    expect(members.createInvite).toHaveBeenCalledWith("org_1", {
      email: "new@acme.xyz",
      role: "EDITOR",
    });
    expect(invalidate).toHaveBeenCalledTimes(2);
    expect(result.current.inviting).toBe(false);
    expect(result.current.draft).toEqual({ email: "", role: "EDITOR" });
  });

  it.each(["", "a@b", "no-at-sign"])(
    "refuses %j without calling the service",
    async (email) => {
      const { result, invalidate } = setup();
      act(() => result.current.setEmail(email));

      act(() => result.current.submit());

      await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith("Enter a valid email address")
      );
      expect(members.createInvite).not.toHaveBeenCalled();
      expect(invalidate).not.toHaveBeenCalled();
    }
  );

  it("refuses without an organization", async () => {
    const { result } = setup(null);
    act(() => result.current.setEmail("a@b.co"));

    act(() => result.current.submit());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("No organization selected")
    );
    expect(members.createInvite).not.toHaveBeenCalled();
  });

  it("keeps the form and text and toasts the message when the invite fails", async () => {
    members.createInvite.mockRejectedValue(new Error("Invite limit reached"));
    const { result, invalidate } = setup();
    act(() => result.current.open());
    act(() => result.current.setEmail("a@b.co"));

    act(() => result.current.submit());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Invite limit reached")
    );
    expect(invalidate).not.toHaveBeenCalled();
    expect(result.current.inviting).toBe(true);
    expect(result.current.draft.email).toBe("a@b.co");
  });

  it("uses a generic message for a non-Error failure", async () => {
    members.createInvite.mockRejectedValue("nope");
    const { result } = setup();
    act(() => result.current.setEmail("a@b.co"));

    act(() => result.current.submit());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Failed to send invite")
    );
  });

  it("points at Billing and re-reads when the last seat was taken meanwhile", async () => {
    members.createInvite.mockRejectedValue(
      new OrganizationMembersError("Upgrade", 402, undefined, "seats")
    );
    const { result, invalidate } = setup();
    act(() => result.current.setEmail("a@b.co"));

    act(() => result.current.submit());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(SEATS_FULL_MESSAGE)
    );
    await waitFor(() => expect(invalidate).toHaveBeenCalledTimes(2));
  });

  it("reports pending while the invite is in flight", async () => {
    members.createInvite.mockReturnValue(new Promise(() => undefined));
    const { result } = setup();
    act(() => result.current.setEmail("a@b.co"));

    act(() => result.current.submit());

    await waitFor(() => expect(result.current.isPending).toBe(true));
  });
});
