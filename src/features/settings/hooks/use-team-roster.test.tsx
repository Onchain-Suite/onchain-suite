import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useTeamRoster } from "./use-team-roster";
import type * as MembersService from "@/settings/organization-members.service";
import type {
  OrganizationInvite,
  OrganizationMember,
} from "@/settings/organization-members.service";

const org = vi.hoisted(() => ({ id: "org_1" as string | null }));
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({
    organizationId: org.id,
    orgHeaders: undefined,
    session: null,
  }),
}));
const myRole = vi.hoisted(() => ({
  role: "OWNER" as "OWNER" | "ADMIN" | "EDITOR" | "VIEWER" | null,
  loading: false,
}));
vi.mock("@/hooks/client/use-my-org-role", () => ({
  useMyOrgRole: () => myRole,
}));
const members = vi.hoisted(() => ({
  listMembers: vi.fn(),
  listInvites: vi.fn(),
}));
vi.mock("@/settings/organization-members.service", async (importOriginal) => ({
  ...(await importOriginal<typeof MembersService>()),
  organizationMembersService: members,
}));
const billing = vi.hoisted(() => ({ getPlanUsage: vi.fn() }));
vi.mock("@/billing/billing.service", () => ({ billingService: billing }));

const member = (userId: string): OrganizationMember => ({
  userId,
  name: userId,
  email: `${userId}@acme.xyz`,
  role: "EDITOR",
  roleLabel: "Editor",
  twoFactorEnabled: false,
  isEnabled: true,
  avatarUrl: null,
  joinedAt: null,
  permissions: null,
});
const invite = (id: string): OrganizationInvite => ({
  id,
  email: `${id}@invited.xyz`,
  role: "VIEWER",
  roleLabel: "Viewer",
  permissions: null,
});

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useTeamRoster(), { wrapper });
}

beforeEach(() => {
  vi.clearAllMocks();
  org.id = "org_1";
  members.listMembers.mockResolvedValue([member("u1")]);
  members.listInvites.mockResolvedValue([]);
  billing.getPlanUsage.mockResolvedValue({ plan: "launch", meters: {} });
});

describe("useTeamRoster", () => {
  it("is loading, not empty, until the roster lands", async () => {
    members.listMembers.mockReturnValue(new Promise(() => undefined));
    members.listInvites.mockReturnValue(new Promise(() => undefined));
    const { result } = setup();
    expect(result.current.isLoading).toBe(true);
    expect(result.current.isEmpty).toBe(false);
  });

  it("lists members first, then invites, five to a page", async () => {
    members.listMembers.mockResolvedValue(["u1", "u2", "u3", "u4"].map(member));
    members.listInvites.mockResolvedValue([invite("i1"), invite("i2")]);
    const { result } = setup();

    await waitFor(() => expect(result.current.pager.total).toBe(6));
    expect(result.current.pager.items.map((r) => r.kind)).toEqual([
      "member",
      "member",
      "member",
      "member",
      "invite",
    ]);
    expect(result.current.pendingInviteCount).toBe(2);
  });

  it("is empty when loaded with no members or invites", async () => {
    members.listMembers.mockResolvedValue([]);
    const { result } = setup();
    await waitFor(() => expect(result.current.isEmpty).toBe(true));
  });

  it("reports a failed roster as an error, not as empty, and retries", async () => {
    members.listMembers.mockRejectedValue(new Error("boom"));
    const { result } = setup();
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.isEmpty).toBe(false);
    expect(result.current.isLoading).toBe(false);

    members.listMembers.mockResolvedValue([member("u1")]);
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.isError).toBe(false));
    expect(result.current.pager.items).toHaveLength(1);
  });

  it("reports a failed invites read as an error, so seats are not undercounted", async () => {
    members.listMembers.mockResolvedValue([member("u1")]);
    members.listInvites.mockRejectedValue(new Error("invites down"));
    const { result } = setup();
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.isEmpty).toBe(false);
  });

  it("only offers edit controls to an owner or admin, and none while the role is unknown", () => {
    for (const [role, expected] of [
      ["OWNER", true],
      ["ADMIN", true],
      ["EDITOR", false],
      ["VIEWER", false],
      [null, false],
    ] as const) {
      myRole.role = role;
      const { result, unmount } = setup();
      expect(result.current.canEdit).toBe(expected);
      unmount();
    }
  });

  it("without an organization is empty and never fetches", async () => {
    org.id = null;
    const { result } = setup();
    expect(result.current.isEmpty).toBe(true);
    expect(result.current.organizationId).toBeNull();
    expect(members.listMembers).not.toHaveBeenCalled();
    expect(billing.getPlanUsage).not.toHaveBeenCalled();
  });

  it("counts roster against the plan's seats, falling back when the meter is empty", async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.seats).not.toBeNull());
    expect(result.current.seats).toMatchObject({ taken: 1, limit: 3 });
    expect(result.current.seatsFull).toBe(false);
  });

  it("is full when members and pending invites fill the meter's limit", async () => {
    billing.getPlanUsage.mockResolvedValue({
      plan: "launch",
      meters: { seats: { used: 2, limit: 3, percent: 66, status: "ok" } },
    });
    members.listInvites.mockResolvedValue([invite("i1")]);
    const { result } = setup();
    await waitFor(() => expect(result.current.seatsFull).toBe(true));
  });

  it("has no seats, and is not full, when plan usage cannot be read", async () => {
    billing.getPlanUsage.mockRejectedValue(new Error("down"));
    const { result } = setup();
    await waitFor(() => expect(result.current.pager.total).toBe(1));
    expect(result.current.seats).toBeNull();
    expect(result.current.seatsFull).toBe(false);
  });
});
