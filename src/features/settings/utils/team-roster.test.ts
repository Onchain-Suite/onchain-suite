import { describe, expect, it } from "vitest";

import {
  avatarInitial,
  buildTeamRows,
  memberDisplayName,
  roleOptionLabel,
  teamRowKey,
  teamSeatUsage,
} from "./team-roster";
import type {
  OrganizationInvite,
  OrganizationMember,
} from "@/settings/organization-members.service";

const member = (userId: string): OrganizationMember => ({
  userId,
  name: `Name ${userId}`,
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

describe("buildTeamRows and teamRowKey", () => {
  it("lists members first, then invites, keyed by their own ids", () => {
    const rows = buildTeamRows([member("u1"), member("u2")], [invite("i1")]);
    expect(rows.map((r) => r.kind)).toEqual(["member", "member", "invite"]);
    expect(rows.map(teamRowKey)).toEqual(["u1", "u2", "i1"]);
  });

  it("is empty for no members and no invites", () => {
    expect(buildTeamRows([], [])).toEqual([]);
  });
});

describe("roleOptionLabel", () => {
  it.each([
    ["ADMIN", "Admin"],
    ["EDITOR", "Editor"],
    ["V", "V"],
    ["", ""],
  ])("%j reads as %j", (role, label) => {
    expect(roleOptionLabel(role)).toBe(label);
  });
});

describe("avatarInitial and memberDisplayName", () => {
  it("upper-cases the first character and tolerates empty text", () => {
    expect(avatarInitial("eddie")).toBe("E");
    expect(avatarInitial("")).toBe("");
  });

  it("falls back to the email when the name is empty", () => {
    expect(memberDisplayName({ name: "", email: "a@b.co" })).toBe("a@b.co");
    expect(memberDisplayName({ name: "Ann", email: "a@b.co" })).toBe("Ann");
  });
});

describe("teamSeatUsage", () => {
  it("counts the meter's used seats plus pending invites against its limit", () => {
    const usage = teamSeatUsage({
      memberCount: 9,
      pendingInviteCount: 1,
      planUsage: {
        plan: "launch",
        meters: { seats: { used: 2, limit: 6, percent: 0, status: "ok" } },
      },
    });
    expect(usage).toMatchObject({ taken: 3, limit: 6, isFull: false });
  });

  it("keeps a real 0 from the meter instead of the roster count", () => {
    const usage = teamSeatUsage({
      memberCount: 2,
      pendingInviteCount: 0,
      planUsage: {
        plan: "launch",
        meters: { seats: { used: 0, limit: 6, percent: 0, status: "ok" } },
      },
    });
    expect(usage?.taken).toBe(0);
  });

  it("falls back to the roster against the plan's included seats", () => {
    const usage = teamSeatUsage({
      memberCount: 2,
      pendingInviteCount: 0,
      planUsage: { plan: "launch", meters: {} },
    });
    expect(usage).toMatchObject({ taken: 2, limit: 3 });
  });

  it("is full once an unaccepted invite holds the last seat", () => {
    const usage = teamSeatUsage({
      memberCount: 0,
      pendingInviteCount: 1,
      planUsage: {
        meters: { seats: { used: 2, limit: 3, percent: 0, status: "ok" } },
      },
    });
    expect(usage?.isFull).toBe(true);
  });

  it("is null when plan usage could not be read", () => {
    expect(
      teamSeatUsage({
        memberCount: 1,
        pendingInviteCount: 0,
        planUsage: undefined,
      })
    ).toBeNull();
  });

  it("is null when there is neither a seat limit nor a plan", () => {
    expect(
      teamSeatUsage({
        memberCount: 1,
        pendingInviteCount: 0,
        planUsage: { meters: {} },
      })
    ).toBeNull();
  });
});
