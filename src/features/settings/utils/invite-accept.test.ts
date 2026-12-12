import { afterEach, describe, expect, it, vi } from "vitest";

import { OrganizationMembersError } from "../organization-members.service";
import {
  formatInviteRole,
  inviteLoginRedirect,
  toAcceptErrorState,
  writeInviteAcceptedCookies,
} from "./invite-accept";

const failure = (status: number) =>
  new OrganizationMembersError("api said no", status);

describe("toAcceptErrorState", () => {
  it.each([400, 404, 410])(
    "treats %i as an invalid or expired link",
    (status) => {
      expect(toAcceptErrorState(failure(status))).toMatchObject({
        phase: "error",
        title: "Invite link is invalid or expired",
      });
    }
  );

  it("treats 409 as already accepted", () => {
    expect(toAcceptErrorState(failure(409))).toMatchObject({
      title: "Invite already accepted",
    });
  });

  it("shows the message of any other failure", () => {
    expect(toAcceptErrorState(failure(500))).toEqual({
      phase: "error",
      title: "Couldn't accept the invite",
      message: "api said no",
    });
    expect(toAcceptErrorState(new Error("offline")).message).toBe("offline");
  });

  it.each([new Error("   "), new Error(""), "string", null, undefined, 42])(
    "falls back to the generic message for %j",
    (error) => {
      expect(toAcceptErrorState(error)).toMatchObject({
        title: "Couldn't accept the invite",
        message:
          "Something went wrong while accepting the invitation. Please try the link again.",
      });
    }
  );
});

describe("formatInviteRole", () => {
  it("capitalises the first letter only", () => {
    expect(formatInviteRole("OWNER")).toBe("Owner");
    expect(formatInviteRole("EDITOR")).toBe("Editor");
  });

  it("has no label for a missing role", () => {
    expect(formatInviteRole(null)).toBeNull();
    expect(formatInviteRole("")).toBeNull();
  });
});

describe("inviteLoginRedirect", () => {
  it("returns to the invite after sign-in", () => {
    expect(inviteLoginRedirect("/login", "abc")).toBe(
      "/login?redirectTo=%2Finvite%2Fabc"
    );
  });

  it("encodes a token with reserved characters twice over", () => {
    expect(inviteLoginRedirect("/login", "a/b?c")).toBe(
      "/login?redirectTo=%2Finvite%2Fa%252Fb%253Fc"
    );
  });
});

describe("writeInviteAcceptedCookies", () => {
  afterEach(() => vi.restoreAllMocks());

  const capture = () => {
    const writes: string[] = [];
    vi.spyOn(document, "cookie", "set").mockImplementation((v) => {
      writes.push(v);
    });
    return writes;
  };

  it("marks onboarding complete and remembers the org", () => {
    const writes = capture();
    writeInviteAcceptedCookies({
      organizationId: "org 1",
      organizationName: null,
      role: null,
    });
    expect(writes).toEqual([
      "onchain.onboardingComplete=1; Path=/; Max-Age=31536000; SameSite=Lax",
      "onchain.selectedOrgId=org%201; Path=/; Max-Age=31536000; SameSite=Lax",
    ]);
  });

  it("skips the org cookie when the response has no org id", () => {
    const writes = capture();
    writeInviteAcceptedCookies({
      organizationId: null,
      organizationName: null,
      role: null,
    });
    expect(writes).toHaveLength(1);
  });
});
