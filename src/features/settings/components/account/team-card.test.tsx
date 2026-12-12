import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import {
  beforeEach,
  describe,
  expect,
  it,
  type MockInstance,
  vi,
} from "vitest";

import { apiClient } from "@/lib/api-client";

import { TeamCard } from "./team-card";
import { billingKeys } from "@/billing";
import { accountKeys } from "@/settings/account.queries";
import type * as MembersService from "@/settings/organization-members.service";
import {
  type OrganizationInvite,
  type OrganizationMember,
  OrganizationMembersError,
  SEATS_FULL_MESSAGE,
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
  role: "OWNER" as string | null,
  loading: false,
}));
vi.mock("@/hooks/client/use-my-org-role", () => ({
  useMyOrgRole: () => myRole,
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));
vi.mock("@/lib/api-client", () => ({ apiClient: { delete: vi.fn() } }));
const members = vi.hoisted(() => ({
  listMembers: vi.fn(),
  listInvites: vi.fn(),
  createInvite: vi.fn(),
  updateMember: vi.fn(),
  removeMember: vi.fn(),
  resendInvite: vi.fn(),
}));
vi.mock("@/settings/organization-members.service", async (importOriginal) => ({
  ...(await importOriginal<typeof MembersService>()),
  organizationMembersService: members,
}));
const billing = vi.hoisted(() => ({ getPlanUsage: vi.fn() }));
vi.mock("@/billing/billing.service", () => ({ billingService: billing }));

const member = (
  userId: string,
  over: Partial<OrganizationMember> = {}
): OrganizationMember => ({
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
  ...over,
});

const invite = (
  id: string,
  over: Partial<OrganizationInvite> = {}
): OrganizationInvite => ({
  id,
  email: `${id}@invited.xyz`,
  role: "VIEWER",
  roleLabel: "Viewer",
  permissions: null,
  ...over,
});

const owner = member("own", { name: "Olivia Owner", role: "OWNER" });

function renderCard() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const invalidate = vi.spyOn(client, "invalidateQueries");
  render(
    <QueryClientProvider client={client}>
      <TeamCard />
    </QueryClientProvider>
  );
  return { client, invalidate };
}

const load = (
  rows: OrganizationMember[],
  pending: OrganizationInvite[] = []
) => {
  members.listMembers.mockResolvedValue(rows);
  members.listInvites.mockResolvedValue(pending);
};

const rowOf = (text: string) => {
  const li = screen.getByText(text, { selector: "div" }).closest("li");
  if (!li) throw new Error(`no row for ${text}`);
  return within(li);
};

async function pickRole(trigger: HTMLElement, option: string) {
  fireEvent.keyDown(trigger, { key: "Enter" });
  fireEvent.click(await screen.findByRole("option", { name: option }));
}

const confirmDialog = async () =>
  within(await screen.findByRole("alertdialog"));
const confirmWith = async (name: string) =>
  fireEvent.click((await confirmDialog()).getByRole("button", { name }));

const openInviteForm = async () => {
  fireEvent.click(await screen.findByRole("button", { name: "Invite member" }));
  return screen.getByPlaceholderText("teammate@company.com");
};

const sentInvalidations = (
  invalidate: MockInstance<QueryClient["invalidateQueries"]>
) => invalidate.mock.calls.map(([filters]) => filters);

beforeEach(() => {
  vi.clearAllMocks();
  org.id = "org_1";
  myRole.role = "OWNER";
  myRole.loading = false;
  load([owner]);
  billing.getPlanUsage.mockResolvedValue({ plan: "launch", meters: {} });
});

describe("TeamCard roster", () => {
  it("shows no empty state while the roster is still loading", () => {
    members.listMembers.mockReturnValue(new Promise(() => undefined));
    members.listInvites.mockReturnValue(new Promise(() => undefined));
    renderCard();

    expect(screen.getByText("Team")).toBeInTheDocument();
    expect(screen.queryByText("No team members yet")).toBeNull();
    expect(screen.queryByRole("listitem")).toBeNull();
  });

  it("lists members with an Owner badge and no controls on the owner", async () => {
    load([owner, member("u2", { name: "Eddie Editor" })]);
    renderCard();

    expect(await screen.findByText("Olivia Owner")).toBeInTheDocument();
    expect(rowOf("Olivia Owner").getByText("Owner")).toBeInTheDocument();
    expect(rowOf("Olivia Owner").queryByRole("button")).toBeNull();
    expect(rowOf("Olivia Owner").queryByRole("combobox")).toBeNull();
    expect(screen.getByText("u2@acme.xyz")).toBeInTheDocument();
    expect(
      rowOf("Eddie Editor").getByRole("button", { name: "Remove" })
    ).toBeEnabled();
    expect(rowOf("Eddie Editor").getByRole("combobox")).toHaveTextContent(
      "Editor"
    );
  });

  it("falls back to the email as the name when a member has none", async () => {
    load([owner, member("u2", { name: "" })]);
    renderCard();

    await screen.findByText("Olivia Owner");
    expect(screen.getAllByText("u2@acme.xyz")).toHaveLength(2);
  });

  it("lists pending invites after members with their role and Resend and Cancel", async () => {
    load([owner], [invite("inv1")]);
    renderCard();

    expect(await screen.findByText("inv1@invited.xyz")).toBeInTheDocument();
    expect(screen.getByText("Pending · Viewer")).toBeInTheDocument();
    const row = rowOf("inv1@invited.xyz");
    expect(row.getByRole("button", { name: "Resend" })).toBeEnabled();
    expect(row.getByRole("button", { name: "Cancel" })).toBeEnabled();
    const rows = screen.getAllByRole("listitem");
    expect(rows[0]).toHaveTextContent("Olivia Owner");
    expect(rows[1]).toHaveTextContent("inv1@invited.xyz");
  });

  it("shows the empty state when there are no members or invites", async () => {
    load([]);
    renderCard();

    expect(await screen.findByText("No team members yet")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Invite teammates to collaborate on segments, campaigns, and sending."
      )
    ).toBeInTheDocument();
  });

  it("shows an error with Retry, not the empty state, when the roster fails to load", async () => {
    members.listMembers.mockRejectedValue(new Error("boom"));
    renderCard();

    expect(
      await screen.findByText(/Couldn't load the team/)
    ).toBeInTheDocument();
    expect(screen.queryByText("No team members yet")).toBeNull();
    expect(toast.error).not.toHaveBeenCalled();

    members.listMembers.mockResolvedValue([owner]);
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByText("Olivia Owner")).toBeInTheDocument();
    expect(screen.queryByText(/Couldn't load the team/)).toBeNull();
    expect(members.listMembers).toHaveBeenCalledTimes(2);
  });

  it("without an organization shows the empty state, disables Invite and never fetches", async () => {
    org.id = null;
    renderCard();

    expect(await screen.findByText("No team members yet")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Invite member" })
    ).toBeDisabled();
    expect(members.listMembers).not.toHaveBeenCalled();
    expect(billing.getPlanUsage).not.toHaveBeenCalled();
  });

  it("pages the roster five at a time, members first", async () => {
    load(
      [owner, member("u2"), member("u3"), member("u4")],
      [invite("inv1"), invite("inv2")]
    );
    renderCard();

    expect(await screen.findByText("1-5 of 6 teammates")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
    expect(screen.queryByText("inv2@invited.xyz")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByText("inv2@invited.xyz")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getByText("6-6 of 6 teammates")).toBeInTheDocument();
  });
});

describe("TeamCard seats", () => {
  it("counts the meter's used seats plus pending invites against its limit", async () => {
    billing.getPlanUsage.mockResolvedValue({
      plan: "launch",
      meters: { seats: { used: 2, limit: 6 } },
    });
    load([owner, member("u2")], [invite("inv1")]);
    renderCard();

    expect(await screen.findByText("3 of 6 taken")).toBeInTheDocument();
    expect(
      screen.getByText("1 invite is holding a seat until it is accepted.")
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Invite member" })).toBeEnabled();
  });

  it("keeps a real 0 from the meter instead of counting the roster", async () => {
    billing.getPlanUsage.mockResolvedValue({
      plan: "launch",
      meters: { seats: { used: 0, limit: 6 } },
    });
    load([owner, member("u2")]);
    renderCard();

    expect(await screen.findByText("0 of 6 taken")).toBeInTheDocument();
  });

  it("falls back to the roster against the plan's included seats when the meter is empty", async () => {
    billing.getPlanUsage.mockResolvedValue({ plan: "launch", meters: {} });
    load([owner, member("u2")]);
    renderCard();

    expect(await screen.findByText("2 of 3 taken")).toBeInTheDocument();
  });

  it("says nothing about seats when the plan usage cannot be read", async () => {
    billing.getPlanUsage.mockRejectedValue(new Error("down"));
    load([owner]);
    renderCard();

    await screen.findByText("Olivia Owner");
    expect(screen.queryByText(/taken/)).toBeNull();
    expect(screen.queryByRole("progressbar")).toBeNull();
    expect(screen.getByRole("button", { name: "Invite member" })).toBeEnabled();
  });

  it("swaps Invite for an Add a seat link to Billing when every seat is taken", async () => {
    billing.getPlanUsage.mockResolvedValue({
      plan: "launch",
      meters: { seats: { used: 3, limit: 3 } },
    });
    load([owner, member("u2"), member("u3")]);
    renderCard();

    expect(await screen.findByText("3 of 3 taken")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Add a seat" })).toHaveAttribute(
      "href",
      "/settings?tab=billing"
    );
    expect(screen.queryByRole("button", { name: "Invite member" })).toBeNull();
  });

  it("counts an unaccepted invite as holding the last seat", async () => {
    billing.getPlanUsage.mockResolvedValue({
      plan: "launch",
      meters: { seats: { used: 2, limit: 3 } },
    });
    load([owner, member("u2")], [invite("inv1")]);
    renderCard();

    expect(await screen.findByText("3 of 3 taken")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Add a seat" })
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Invite member" })).toBeNull();
  });
});

describe("TeamCard invite", () => {
  it("sends the trimmed, lower-cased email with the default Editor role", async () => {
    members.createInvite.mockResolvedValue({});
    const { invalidate } = renderCard();
    const email = await openInviteForm();

    fireEvent.change(email, { target: { value: "  New.Person@Acme.XYZ " } });
    fireEvent.click(screen.getByRole("button", { name: "Send invite" }));

    await waitFor(() => {
      expect(members.createInvite).toHaveBeenCalledWith("org_1", {
        email: "new.person@acme.xyz",
        role: "EDITOR",
      });
    });
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Invite sent")
    );
    expect(sentInvalidations(invalidate)).toEqual(
      expect.arrayContaining([
        { queryKey: accountKeys.members("org_1") },
        { queryKey: billingKeys.planUsage("org_1") },
      ])
    );
    // The form closes and the next one starts empty.
    await waitFor(() =>
      expect(screen.queryByPlaceholderText("teammate@company.com")).toBeNull()
    );
    expect(screen.getByRole("button", { name: "Invite member" })).toBeEnabled();
    expect((await openInviteForm()).getAttribute("value")).toBe("");
  });

  it("sends the role picked in the form", async () => {
    members.createInvite.mockResolvedValue({});
    renderCard();
    const email = await openInviteForm();

    fireEvent.change(email, { target: { value: "a@b.co" } });
    await pickRole(screen.getByRole("combobox"), "Viewer");
    fireEvent.click(screen.getByRole("button", { name: "Send invite" }));

    await waitFor(() => {
      expect(members.createInvite).toHaveBeenCalledWith("org_1", {
        email: "a@b.co",
        role: "VIEWER",
      });
    });
  });

  it("refuses an email without a dot in its domain and keeps the form open", async () => {
    const { invalidate } = renderCard();
    const email = await openInviteForm();

    // Passes the browser's own type=email check, fails the card's.
    fireEvent.change(email, { target: { value: "a@b" } });
    fireEvent.click(screen.getByRole("button", { name: "Send invite" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Enter a valid email address")
    );
    expect(members.createInvite).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
    expect(screen.getByPlaceholderText("teammate@company.com")).toHaveValue(
      "a@b"
    );
  });

  it("never submits text with no @ at all (native email validation blocks it)", async () => {
    renderCard();
    const email = await openInviteForm();

    fireEvent.change(email, { target: { value: "not-an-email" } });
    fireEvent.click(screen.getByRole("button", { name: "Send invite" }));

    expect(members.createInvite).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("shows Sending and disables the button while the invite is in flight", async () => {
    let finish: (value: unknown) => void = () => undefined;
    members.createInvite.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      })
    );
    renderCard();
    const email = await openInviteForm();

    fireEvent.change(email, { target: { value: "a@b.co" } });
    fireEvent.click(screen.getByRole("button", { name: "Send invite" }));

    expect(
      await screen.findByRole("button", { name: "Sending…" })
    ).toBeDisabled();
    finish({});
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Invite sent")
    );
  });

  it("keeps the form and its text, toasts the message and writes nothing when the invite fails", async () => {
    members.createInvite.mockRejectedValue(new Error("Invite limit reached"));
    const { invalidate } = renderCard();
    const email = await openInviteForm();

    fireEvent.change(email, { target: { value: "a@b.co" } });
    fireEvent.click(screen.getByRole("button", { name: "Send invite" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Invite limit reached")
    );
    expect(toast.success).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
    expect(screen.getByPlaceholderText("teammate@company.com")).toHaveValue(
      "a@b.co"
    );
    expect(screen.getByRole("button", { name: "Send invite" })).toBeEnabled();
  });

  it("uses a generic message when the failure is not an Error", async () => {
    members.createInvite.mockRejectedValue("nope");
    renderCard();
    const email = await openInviteForm();

    fireEvent.change(email, { target: { value: "a@b.co" } });
    fireEvent.click(screen.getByRole("button", { name: "Send invite" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Failed to send invite")
    );
  });

  it("points at Billing and re-reads the roster and seats when the last seat was taken meanwhile", async () => {
    members.createInvite.mockRejectedValue(
      new OrganizationMembersError("Upgrade", 402, undefined, "seats")
    );
    const { invalidate } = renderCard();
    const email = await openInviteForm();

    fireEvent.change(email, { target: { value: "a@b.co" } });
    fireEvent.click(screen.getByRole("button", { name: "Send invite" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(SEATS_FULL_MESSAGE)
    );
    await waitFor(() => {
      expect(sentInvalidations(invalidate)).toEqual(
        expect.arrayContaining([
          { queryKey: accountKeys.members("org_1") },
          { queryKey: billingKeys.planUsage("org_1") },
        ])
      );
    });
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("closes the form on Cancel without calling the service", async () => {
    renderCard();
    await openInviteForm();

    const form = screen
      .getByPlaceholderText("teammate@company.com")
      .closest("form");
    if (!form) throw new Error("no form");
    fireEvent.click(within(form).getByRole("button", { name: "Cancel" }));

    expect(screen.queryByPlaceholderText("teammate@company.com")).toBeNull();
    expect(members.createInvite).not.toHaveBeenCalled();
  });

  it("clears the typed email and role on Cancel, so the next open starts empty", async () => {
    renderCard();
    const email = await openInviteForm();

    fireEvent.change(email, { target: { value: "half@typed.xyz" } });
    await pickRole(screen.getByRole("combobox"), "Viewer");
    const form = email.closest("form");
    if (!form) throw new Error("no form");
    fireEvent.click(within(form).getByRole("button", { name: "Cancel" }));

    const reopened = await openInviteForm();
    expect(reopened).toHaveValue("");
    expect(screen.getByRole("combobox")).toHaveTextContent("Editor");
  });
});

describe("TeamCard member actions", () => {
  beforeEach(() => load([owner, member("u2", { name: "Eddie Editor" })]));

  it("changes a member's role and refreshes the roster and seats", async () => {
    members.updateMember.mockResolvedValue({});
    const { invalidate } = renderCard();
    await screen.findByText("Eddie Editor");

    await pickRole(rowOf("Eddie Editor").getByRole("combobox"), "Admin");

    await waitFor(() => {
      expect(members.updateMember).toHaveBeenCalledWith("org_1", "u2", {
        role: "ADMIN",
      });
    });
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Role updated")
    );
    expect(sentInvalidations(invalidate)).toEqual(
      expect.arrayContaining([
        { queryKey: accountKeys.members("org_1") },
        { queryKey: billingKeys.planUsage("org_1") },
      ])
    );
  });

  it("toasts the message and does not refresh when a role change fails", async () => {
    members.updateMember.mockRejectedValue(new Error("Owners cannot change"));
    const { invalidate } = renderCard();
    await screen.findByText("Eddie Editor");

    await pickRole(rowOf("Eddie Editor").getByRole("combobox"), "Viewer");

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Owners cannot change")
    );
    expect(toast.success).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
  });

  const clickRemove = () =>
    fireEvent.click(
      rowOf("Eddie Editor").getByRole("button", { name: "Remove" })
    );

  it("asks first, naming the member, and removes nothing until Confirm", async () => {
    members.removeMember.mockResolvedValue({});
    const { invalidate } = renderCard();
    await screen.findByText("Eddie Editor");

    clickRemove();

    const dialog = await confirmDialog();
    expect(dialog.getByText("Remove Eddie Editor?")).toBeInTheDocument();
    expect(members.removeMember).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();

    await confirmWith("Remove");

    await waitFor(() => {
      expect(members.removeMember).toHaveBeenCalledWith("org_1", "u2");
    });
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Member removed")
    );
    expect(sentInvalidations(invalidate)).toEqual(
      expect.arrayContaining([
        { queryKey: accountKeys.members("org_1") },
        { queryKey: billingKeys.planUsage("org_1") },
      ])
    );
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });

  it("closes the confirm on Cancel or Escape without removing", async () => {
    renderCard();
    await screen.findByText("Eddie Editor");

    clickRemove();
    await confirmWith("Cancel");
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());

    clickRemove();
    fireEvent.keyDown(await screen.findByRole("alertdialog"), {
      key: "Escape",
    });
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());

    expect(members.removeMember).not.toHaveBeenCalled();
    expect(screen.getByText("Eddie Editor")).toBeInTheDocument();
  });

  it("disables Confirm while a removal is in flight", async () => {
    members.removeMember.mockReturnValue(new Promise(() => undefined));
    renderCard();
    await screen.findByText("Eddie Editor");

    clickRemove();
    await confirmWith("Remove");

    await waitFor(async () =>
      expect(
        (await confirmDialog()).getByRole("button", { name: "Remove" })
      ).toBeDisabled()
    );
    expect(members.removeMember).toHaveBeenCalledTimes(1);
  });

  it("keeps the member listed and the confirm open, and toasts, when removal fails", async () => {
    members.removeMember.mockRejectedValue(new Error("Last owner"));
    const { invalidate } = renderCard();
    await screen.findByText("Eddie Editor");

    clickRemove();
    await confirmWith("Remove");

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Last owner"));
    expect(toast.success).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
    expect(screen.getByText("Eddie Editor")).toBeInTheDocument();
    await waitFor(async () =>
      expect(
        (await confirmDialog()).getByRole("button", { name: "Remove" })
      ).toBeEnabled()
    );
  });

  it("uses a generic message when a removal fails without an Error", async () => {
    members.removeMember.mockRejectedValue(undefined);
    renderCard();
    await screen.findByText("Eddie Editor");

    clickRemove();
    await confirmWith("Remove");

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Failed to remove member")
    );
  });
});

describe("TeamCard invite actions", () => {
  beforeEach(() => load([owner], [invite("inv1")]));

  const clickCancel = () =>
    fireEvent.click(
      rowOf("inv1@invited.xyz").getByRole("button", { name: "Cancel" })
    );

  it("resends an invite, toasts and re-reads the roster", async () => {
    members.resendInvite.mockResolvedValue({});
    const { invalidate } = renderCard();
    await screen.findByText("inv1@invited.xyz");

    fireEvent.click(
      rowOf("inv1@invited.xyz").getByRole("button", { name: "Resend" })
    );

    await waitFor(() => {
      expect(members.resendInvite).toHaveBeenCalledWith("org_1", "inv1");
    });
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Invite resent")
    );
    expect(sentInvalidations(invalidate)).toEqual(
      expect.arrayContaining([{ queryKey: accountKeys.members("org_1") }])
    );
  });

  it("toasts the message when a resend fails", async () => {
    members.resendInvite.mockRejectedValue(new Error("5 per minute"));
    renderCard();
    await screen.findByText("inv1@invited.xyz");

    fireEvent.click(
      rowOf("inv1@invited.xyz").getByRole("button", { name: "Resend" })
    );

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("5 per minute")
    );
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("asks first and cancels the invite through the org-scoped endpoint only on Confirm", async () => {
    vi.mocked(apiClient.delete).mockResolvedValue({});
    const { invalidate } = renderCard();
    await screen.findByText("inv1@invited.xyz");

    clickCancel();

    const dialog = await confirmDialog();
    expect(
      dialog.getByText("Cancel the invite to inv1@invited.xyz?")
    ).toBeInTheDocument();
    expect(dialog.getByText(/link stops working/)).toBeInTheDocument();
    expect(apiClient.delete).not.toHaveBeenCalled();

    await confirmWith("Cancel invite");

    await waitFor(() => {
      expect(apiClient.delete).toHaveBeenCalledWith(
        "/organizations/org_1/invites/inv1",
        { headers: { "x-org-id": "org_1" } }
      );
    });
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Invite cancelled")
    );
    expect(sentInvalidations(invalidate)).toEqual(
      expect.arrayContaining([
        { queryKey: accountKeys.members("org_1") },
        { queryKey: billingKeys.planUsage("org_1") },
      ])
    );
  });

  it("keeps the invite when the confirm is dismissed", async () => {
    renderCard();
    await screen.findByText("inv1@invited.xyz");

    clickCancel();
    await confirmWith("Cancel");

    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(apiClient.delete).not.toHaveBeenCalled();
  });

  it("keeps the invite and the confirm open, and toasts, when cancelling fails", async () => {
    vi.mocked(apiClient.delete).mockRejectedValue(new Error("Not found"));
    const { invalidate } = renderCard();
    await screen.findByText("inv1@invited.xyz");

    clickCancel();
    await confirmWith("Cancel invite");

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Not found"));
    expect(toast.success).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
    expect(screen.getByText("inv1@invited.xyz")).toBeInTheDocument();
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });
});

describe("TeamCard permissions", () => {
  beforeEach(() =>
    load([owner, member("u2", { name: "Eddie Editor" })], [invite("inv1")])
  );

  // A full workspace would show "Add a seat" to an editor, so prove it is hidden.
  beforeEach(() =>
    billing.getPlanUsage.mockResolvedValue({
      plan: "launch",
      meters: { seats: { used: 3, limit: 3 } },
    })
  );

  const expectReadOnly = async () => {
    expect(await screen.findByText("Eddie Editor")).toBeInTheDocument();
    expect(screen.getByText("inv1@invited.xyz")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Invite member" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Add a seat" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Remove" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Resend" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Cancel" })).toBeNull();
    expect(screen.queryByRole("combobox")).toBeNull();
  };

  it("gives an admin the invite form and every row control", async () => {
    myRole.role = "ADMIN";
    billing.getPlanUsage.mockResolvedValue({
      plan: "launch",
      meters: { seats: { used: 2, limit: 6 } },
    });
    renderCard();

    await screen.findByText("Eddie Editor");
    expect(screen.getByRole("button", { name: "Invite member" })).toBeEnabled();
    expect(
      rowOf("Eddie Editor").getByRole("button", { name: "Remove" })
    ).toBeInTheDocument();
    expect(rowOf("Eddie Editor").getByRole("combobox")).toBeInTheDocument();
    expect(
      rowOf("inv1@invited.xyz").getByRole("button", { name: "Resend" })
    ).toBeInTheDocument();
  });

  it.each(["EDITOR", "VIEWER"])(
    "shows a %s the roster read-only, with the role as text",
    async (role) => {
      myRole.role = role;
      renderCard();

      await expectReadOnly();
      expect(rowOf("Eddie Editor").getByText("Editor")).toBeInTheDocument();
      expect(screen.getByText("Pending · Viewer")).toBeInTheDocument();
    }
  );

  it("shows no controls, and no read-only note, while the role is unknown", async () => {
    myRole.role = null;
    myRole.loading = true;
    renderCard();

    await expectReadOnly();
    expect(screen.queryByText(/read-only|read only|permission/i)).toBeNull();
  });

  it("shows no controls when the role could not be read", async () => {
    myRole.role = null;
    renderCard();

    await expectReadOnly();
  });
});
