import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  INVITE_RATE_LIMIT_MESSAGE,
  isRateLimitError,
  isSeatLimitError,
  normalizeInvites,
  normalizeMembers,
  OrganizationMembersError,
  organizationMembersService as service,
  SEATS_FULL_MESSAGE,
} from "./organization-members.service";

const { request } = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock("@/lib/api-client", () => ({ apiClient: { request } }));

const HEADERS = { "x-org-id": "org_1", "x-onchain-silent-error": "1" };

const httpError = (status: number, data: unknown, message = "Request failed") =>
  Object.assign(new Error(message), { response: { status, data } });

/** Await a promise that must reject and return the typed error. */
const failure = async (promise: Promise<unknown>) => {
  try {
    await promise;
  } catch (e) {
    return e as OrganizationMembersError;
  }
  throw new Error("expected the call to reject");
};

const clearCookie = () => {
  document.cookie = "onchain.selectedOrgId=; max-age=0; path=/";
};

beforeEach(() => {
  request.mockReset();
  clearCookie();
});

describe("organization members service: requests", () => {
  it("lists members with the org header and the paging and search params", async () => {
    request.mockResolvedValue({ data: { success: true, data: [] } });
    await service.listMembers("org_1", { page: 2, limit: 10, search: "ann" });
    expect(request).toHaveBeenCalledWith({
      method: "GET",
      url: "/organizations/org_1/members",
      params: { page: 2, limit: 10, search: "ann" },
      headers: HEADERS,
    });
  });

  it("sends undefined params when no paging is given", async () => {
    request.mockResolvedValue({ data: { data: [] } });
    await service.listMembers("org_1");
    expect(request).toHaveBeenCalledWith({
      method: "GET",
      url: "/organizations/org_1/members",
      params: { page: undefined, limit: undefined, search: undefined },
      headers: HEADERS,
    });
  });

  it("patches a member with the body as data and returns the unwrapped data", async () => {
    request.mockResolvedValue({ data: { success: true, data: { ok: 1 } } });
    const result = await service.updateMember("org_1", "u_9", {
      role: "EDITOR",
      isEnabled: false,
    });
    expect(result).toEqual({ ok: 1 });
    expect(request).toHaveBeenCalledWith({
      method: "PATCH",
      url: "/organizations/org_1/members/u_9",
      data: { role: "EDITOR", isEnabled: false },
      headers: HEADERS,
    });
  });

  it("deletes a member", async () => {
    request.mockResolvedValue({ data: { success: true, data: null } });
    const result = await service.removeMember("org_1", "u_9");
    expect(result).toBeNull();
    expect(request).toHaveBeenCalledWith({
      method: "DELETE",
      url: "/organizations/org_1/members/u_9",
      headers: HEADERS,
    });
  });

  it("creates an invite with the email and role as data", async () => {
    request.mockResolvedValue({ data: { data: { id: "inv_1" } } });
    const result = await service.createInvite("org_1", {
      email: "a@b.co",
      role: "ADMIN",
    });
    expect(result).toEqual({ id: "inv_1" });
    expect(request).toHaveBeenCalledWith({
      method: "POST",
      url: "/organizations/org_1/invites",
      data: { email: "a@b.co", role: "ADMIN" },
      headers: HEADERS,
    });
  });

  it("lists pending invites and normalizes them", async () => {
    request.mockResolvedValue({
      data: {
        success: true,
        data: [{ id: "inv_1", email: "a@b.co", role: "editor" }],
      },
    });
    const invites = await service.listInvites("org_1");
    expect(request).toHaveBeenCalledWith({
      method: "GET",
      url: "/organizations/org_1/invites",
      headers: HEADERS,
    });
    expect(invites).toEqual([
      {
        id: "inv_1",
        email: "a@b.co",
        role: "EDITOR",
        roleLabel: "Editor",
        permissions: null,
      },
    ]);
  });

  it("resends an invite", async () => {
    request.mockResolvedValue({ data: { data: { sent: true } } });
    const result = await service.resendInvite("org_1", "inv_1");
    expect(result).toEqual({ sent: true });
    expect(request).toHaveBeenCalledWith({
      method: "POST",
      url: "/organizations/org_1/invites/inv_1/resend",
      headers: HEADERS,
    });
  });

  it("falls back to the selected-org cookie when the org id is empty", async () => {
    document.cookie = "onchain.selectedOrgId=cookie_org; path=/";
    request.mockResolvedValue({ data: { data: [] } });
    await service.listMembers(undefined as unknown as string);
    expect(request.mock.calls[0][0].headers).toEqual({
      "x-org-id": "cookie_org",
      "x-onchain-silent-error": "1",
    });
  });

  it("omits the org header when no org is known", async () => {
    request.mockResolvedValue({ data: { data: [] } });
    await service.listMembers(undefined as unknown as string);
    expect(request.mock.calls[0][0].headers).toEqual({
      "x-onchain-silent-error": "1",
    });
  });
});

describe("organization members service: envelope", () => {
  it("returns the raw payload when there is no data key", async () => {
    request.mockResolvedValue({ data: { ok: true } });
    expect(await service.updateMember("org_1", "u", {})).toEqual({ ok: true });
  });

  it("returns undefined for an empty response body", async () => {
    request.mockResolvedValue({ data: undefined });
    expect(await service.removeMember("org_1", "u")).toBeUndefined();
  });

  it("lists nothing when the envelope data is null or missing", async () => {
    request.mockResolvedValue({ data: { success: true, data: null } });
    expect(await service.listMembers("org_1")).toEqual([]);
    request.mockResolvedValue({ data: {} });
    expect(await service.listMembers("org_1")).toEqual([]);
    request.mockResolvedValue({ data: undefined });
    expect(await service.listInvites("org_1")).toEqual([]);
  });

  it("reads rows from items, members, invites or a nested data array", async () => {
    const row = { email: "a@b.co", userId: "u1" };
    for (const body of [
      { data: { items: [row] } },
      { data: { members: [row] } },
      { data: { invites: [row] } },
      { data: { data: [row] } },
      { data: [row] },
      [row],
    ]) {
      request.mockResolvedValue({ data: body });
      const members = await service.listMembers("org_1");
      expect(members.map((m) => m.email)).toEqual(["a@b.co"]);
    }
  });
});

describe("organization members service: acceptInvite", () => {
  it("posts to the global accept endpoint with an encoded token and no org header", async () => {
    document.cookie = "onchain.selectedOrgId=cookie_org; path=/";
    request.mockResolvedValue({ data: { data: {} } });
    await service.acceptInvite("a/b c");
    expect(request).toHaveBeenCalledWith({
      method: "POST",
      url: "/invites/a%2Fb%20c/accept",
      headers: { "x-onchain-silent-error": "1" },
    });
  });

  it("reads the flat organization fields", async () => {
    request.mockResolvedValue({
      data: {
        success: true,
        data: {
          organizationId: "org_7",
          organizationName: "Acme",
          role: "admin",
        },
      },
    });
    expect(await service.acceptInvite("tok")).toEqual({
      organizationId: "org_7",
      organizationName: "Acme",
      role: "ADMIN",
    });
  });

  it("reads a nested organization object and the orgName alias", async () => {
    request.mockResolvedValue({
      data: { data: { organization: { id: "org_8", name: "Nest" } } },
    });
    expect(await service.acceptInvite("tok")).toEqual({
      organizationId: "org_8",
      organizationName: "Nest",
      role: null,
    });
    request.mockResolvedValue({ data: { data: { orgName: "Alias" } } });
    expect((await service.acceptInvite("tok")).organizationName).toBe("Alias");
  });

  it("maps an unknown role to VIEWER and a missing role to null", async () => {
    request.mockResolvedValue({ data: { data: { role: "weird" } } });
    expect((await service.acceptInvite("tok")).role).toBe("VIEWER");
    request.mockResolvedValue({ data: { data: { role: "  " } } });
    expect((await service.acceptInvite("tok")).role).toBeNull();
  });

  it("returns all nulls for a null or empty envelope", async () => {
    const empty = {
      organizationId: null,
      organizationName: null,
      role: null,
    };
    request.mockResolvedValue({ data: { success: true, data: null } });
    expect(await service.acceptInvite("tok")).toEqual(empty);
    request.mockResolvedValue({ data: undefined });
    expect(await service.acceptInvite("tok")).toEqual(empty);
  });
});

describe("organization members service: failures", () => {
  it("wraps a backend nested error message with the status and cause", async () => {
    const cause = httpError(403, { error: { message: "Not allowed" } });
    request.mockRejectedValue(cause);
    const error = await failure(service.removeMember("org_1", "u"));
    expect(error).toBeInstanceOf(OrganizationMembersError);
    expect(error.name).toBe("OrganizationMembersError");
    expect(error.message).toBe("Not allowed");
    expect(error.status).toBe(403);
    expect(error.limitKey).toBeNull();
    expect(error.cause).toBe(cause);
  });

  it("uses the top-level message when there is no nested error", async () => {
    request.mockRejectedValue(httpError(400, { message: "Bad email" }));
    await expect(
      service.createInvite("org_1", { email: "x", role: "VIEWER" })
    ).rejects.toMatchObject({ message: "Bad email", status: 400 });
  });

  it("falls back to the transport error message, then to a default", async () => {
    request.mockRejectedValue(httpError(500, {}, "Boom"));
    await expect(service.listInvites("org_1")).rejects.toMatchObject({
      message: "Boom",
      status: 500,
    });
    request.mockRejectedValue(new Error("Network Error"));
    await expect(service.listInvites("org_1")).rejects.toMatchObject({
      message: "Network Error",
      status: null,
    });
  });

  it("replaces the message on a 429 with the invite rate-limit text", async () => {
    request.mockRejectedValue(httpError(429, { message: "Too many" }));
    const error = await failure(service.resendInvite("org_1", "i"));
    expect(error.message).toBe(INVITE_RATE_LIMIT_MESSAGE);
    expect(isRateLimitError(error)).toBe(true);
  });

  it("reads the plan limit key from the top level or the nested error", async () => {
    request.mockRejectedValue(
      httpError(402, { limitKey: "seats", message: "Upgrade" })
    );
    let error = await failure(
      service.createInvite("org_1", { email: "x", role: "VIEWER" })
    );
    expect(error.limitKey).toBe("seats");
    expect(isSeatLimitError(error)).toBe(true);

    request.mockRejectedValue(
      httpError(402, { error: { limitKey: "contacts", message: "Upgrade" } })
    );
    error = await failure(
      service.createInvite("org_1", { email: "x", role: "VIEWER" })
    );
    expect(error.limitKey).toBe("contacts");
    expect(isSeatLimitError(error)).toBe(false);
  });

  it("propagates rejection for every method", async () => {
    request.mockRejectedValue(new Error("down"));
    const calls = [
      service.listMembers("o"),
      service.updateMember("o", "u", {}),
      service.removeMember("o", "u"),
      service.createInvite("o", { email: "a", role: "ADMIN" }),
      service.listInvites("o"),
      service.resendInvite("o", "i"),
      service.acceptInvite("t"),
    ];
    for (const call of calls) {
      await expect(call).rejects.toBeInstanceOf(OrganizationMembersError);
    }
  });
});

describe("organization members service: error predicates", () => {
  it("treats a 402 with no limit key as a seat limit, but not other statuses", () => {
    expect(isSeatLimitError(new OrganizationMembersError("x", 402))).toBe(true);
    expect(isSeatLimitError(new OrganizationMembersError("x", 403))).toBe(
      false
    );
    expect(isSeatLimitError(new Error("x"))).toBe(false);
    expect(isRateLimitError(new Error("x"))).toBe(false);
    expect(SEATS_FULL_MESSAGE).toContain("seats are taken");
  });
});

describe("normalizeMembers", () => {
  it("reads a flat row with every field", () => {
    const [member] = normalizeMembers([
      {
        userId: "u1",
        name: "Ann",
        email: " ann@x.co ",
        role: "owner",
        roleLabel: "Boss",
        twoFactorEnabled: true,
        isEnabled: false,
        avatarUrl: "https://a/x.png",
        joinedAt: "2026-01-01",
        permissions: { canManageMembers: true, canSendEmail: true },
      },
    ]);
    expect(member).toEqual({
      userId: "u1",
      name: "Ann",
      email: "ann@x.co",
      role: "OWNER",
      roleLabel: "Boss",
      twoFactorEnabled: true,
      isEnabled: false,
      avatarUrl: "https://a/x.png",
      joinedAt: "2026-01-01",
      permissions: {
        canManageMembers: true,
        canManageSenderIdentities: false,
        canEditCampaigns: false,
        canSendEmail: true,
        canLaunchCampaigns: false,
        canViewSettings: false,
      },
    });
  });

  it("reads a better-auth style row with a nested user", () => {
    const [member] = normalizeMembers({
      data: [
        {
          id: "m1",
          role: "ADMIN",
          createdAt: "2026-02-02",
          user: {
            id: "u2",
            email: "bo@x.co",
            name: "Bo",
            image: "https://i/y.png",
            twoFactorEnabled: true,
          },
        },
      ],
    });
    expect(member).toMatchObject({
      userId: "u2",
      name: "Bo",
      email: "bo@x.co",
      role: "ADMIN",
      roleLabel: "Admin",
      twoFactorEnabled: true,
      isEnabled: true,
      avatarUrl: "https://i/y.png",
      joinedAt: "2026-02-02",
      permissions: null,
    });
  });

  it("defaults the role to VIEWER, the name to the email and builds an id", () => {
    const rows = normalizeMembers([{ email: "c@x.co" }, { email: "d@x.co" }]);
    expect(rows[0]).toMatchObject({
      userId: "c@x.co-0",
      name: "c@x.co",
      role: "VIEWER",
      roleLabel: "Viewer",
      avatarUrl: null,
      joinedAt: null,
    });
    expect(rows[1].userId).toBe("d@x.co-1");
  });

  it("drops rows without an email and non-object rows", () => {
    expect(
      normalizeMembers([{ name: "No email" }, null, "str", { email: " " }])
    ).toEqual([]);
  });

  it("returns an empty list for non-list payloads", () => {
    expect(normalizeMembers(null)).toEqual([]);
    expect(normalizeMembers("nope")).toEqual([]);
    expect(normalizeMembers({ data: "nope" })).toEqual([]);
  });
});

describe("normalizeInvites", () => {
  it("reads the planned permissions and id aliases", () => {
    const [invite] = normalizeInvites([
      {
        inviteId: "i1",
        email: "e@x.co",
        roleLabel: "viewer",
        plannedPermissions: { canViewSettings: true },
      },
    ]);
    expect(invite.id).toBe("i1");
    expect(invite.role).toBe("VIEWER");
    expect(invite.permissions?.canViewSettings).toBe(true);
  });

  it("builds an id from the email and index, and drops rows without an email", () => {
    const rows = normalizeInvites([{ role: "ADMIN" }, { email: "f@x.co" }]);
    expect(rows).toHaveLength(1);
    expect(rows[0].id).toBe("f@x.co-1");
  });
});
