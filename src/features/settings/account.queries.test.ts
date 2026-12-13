import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { accountKeys, accountQueries } from "./account.queries";
import { OrganizationMembersError } from "@/settings/utils/organization-members-error";

const { get, members } = vi.hoisted(() => ({
  get: vi.fn(),
  members: { listMembers: vi.fn(), listInvites: vi.fn() },
}));
vi.mock("@/lib/api-client", () => ({ apiClient: { get } }));
vi.mock("./organization-members.service", () => ({
  organizationMembersService: members,
}));

const client = () => new QueryClient();

beforeEach(() => {
  get.mockReset();
  members.listMembers.mockReset();
  members.listInvites.mockReset();
});

describe("accountKeys", () => {
  it("keeps the old shapes", () => {
    expect(accountKeys.members("o1")).toEqual(["account", "members", "o1"]);
    expect(accountKeys.branding(null)).toEqual(["account", "branding", null]);
    expect(accountQueries.members("o1").queryKey).toEqual(
      accountKeys.members("o1")
    );
    expect(accountQueries.branding("o1").queryKey).toEqual(
      accountKeys.branding("o1")
    );
  });
});

describe("accountQueries.members", () => {
  it("is disabled without an org", () => {
    expect(accountQueries.members(null).enabled).toBe(false);
    expect(accountQueries.members("o1").enabled).toBe(true);
  });

  it("reads roster and invites for the org", async () => {
    members.listMembers.mockResolvedValue([{ id: "m" }]);
    members.listInvites.mockResolvedValue([{ id: "i" }]);
    const data = await client().fetchQuery(accountQueries.members("o1"));
    expect(members.listMembers).toHaveBeenCalledWith("o1");
    expect(members.listInvites).toHaveBeenCalledWith("o1");
    expect(data).toEqual({ members: [{ id: "m" }], invites: [{ id: "i" }] });
  });

  it("fails when the members read fails, so a card cannot show it as empty", async () => {
    members.listMembers.mockRejectedValue(new Error("403"));
    members.listInvites.mockResolvedValue([{ id: "i" }]);
    await expect(
      client().fetchQuery(accountQueries.members("o1"))
    ).rejects.toThrow("403");
  });

  // Changed: this used to pass for any error (new Error("403")); now only a
  // 401/403 refusal reads as no pending invites.
  it.each([401, 403])(
    "reads a %i (role may not list invites) as no pending invites",
    async (status) => {
      members.listMembers.mockResolvedValue([{ id: "m" }]);
      members.listInvites.mockRejectedValue(
        new OrganizationMembersError("refused", status)
      );
      const data = await client().fetchQuery(accountQueries.members("o1"));
      expect(data).toEqual({ members: [{ id: "m" }], invites: [] });
    }
  );

  it.each([500, 429, null])(
    "fails when the invites read fails with %s, so seats are never undercounted",
    async (status) => {
      members.listMembers.mockResolvedValue([{ id: "m" }]);
      members.listInvites.mockRejectedValue(
        new OrganizationMembersError("invites down", status)
      );
      await expect(
        client().fetchQuery(accountQueries.members("o1"))
      ).rejects.toThrow("invites down");
    }
  );

  it("fails on a plain error from the invites read", async () => {
    members.listMembers.mockResolvedValue([{ id: "m" }]);
    members.listInvites.mockRejectedValue(new Error("boom"));
    await expect(
      client().fetchQuery(accountQueries.members("o1"))
    ).rejects.toThrow("boom");
  });
});

describe("accountQueries.branding", () => {
  it("sends the org headers and normalises the payload", async () => {
    get.mockResolvedValue({
      data: { data: { brandColor: "ff6828", logoUrl: "" } },
    });
    const data = await client().fetchQuery(accountQueries.branding("o1"));
    expect(get).toHaveBeenCalledWith("/organization/branding", {
      headers: { "x-org-id": "o1", "x-onchain-silent-error": "1" },
    });
    expect(data.accent).toBe("#ff6828");
  });

  it("propagates a request rejection and is disabled without an org", async () => {
    get.mockRejectedValue(new Error("500"));
    await expect(
      client().fetchQuery(accountQueries.branding("o1"))
    ).rejects.toThrow("500");
    expect(accountQueries.branding(null).enabled).toBe(false);
  });
});
