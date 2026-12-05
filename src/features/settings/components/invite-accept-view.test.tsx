import { render, screen, waitFor } from "@testing-library/react";
import { StrictMode } from "react";
import { describe, expect, it, vi } from "vitest";

import { InviteAcceptView } from "./invite-accept-view";

const { replace, acceptInvite } = vi.hoisted(() => ({
  replace: vi.fn(),
  acceptInvite: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("@/lib/auth-client", () => ({
  useSession: () => ({ data: { user: { id: "u1" } }, isPending: false }),
}));
vi.mock("@/features/settings/organization-members.service", () => ({
  OrganizationMembersError: class extends Error {
    status = 0;
  },
  organizationMembersService: { acceptInvite },
}));

describe("InviteAcceptView", () => {
  it("accepts once and still handles the response under StrictMode", async () => {
    acceptInvite.mockResolvedValue({ organizationId: "org1" });
    render(
      <StrictMode>
        <InviteAcceptView token="t1" />
      </StrictMode>
    );
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(acceptInvite).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/Couldn't accept/)).toBeNull();
  });
});
