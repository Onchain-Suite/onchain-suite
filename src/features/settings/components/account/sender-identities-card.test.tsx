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

import { SenderIdentitiesCard } from "./sender-identities-card";
import { campaignKeys } from "@/campaigns";
import {
  senderIdentitiesKeys,
  type SenderIdentity,
} from "@/settings/sender-identities.service";

const org = vi.hoisted(() => ({ id: "org_1" as string | null }));
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({
    organizationId: org.id,
    orgHeaders: undefined,
    session: null,
  }),
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));
const api = vi.hoisted(() => ({
  listSenderIdentities: vi.fn(),
  createSenderIdentity: vi.fn(),
  renameSenderIdentity: vi.fn(),
  deleteSenderIdentity: vi.fn(),
  recheckSenderIdentity: vi.fn(),
  setDefaultSenderIdentity: vi.fn(),
  getDomainAuthentication: vi.fn(),
}));
vi.mock("@/settings/sender-identities-identities.service", () => ({
  senderIdentitiesIdentitiesService: api,
}));

const sender = (
  id: string,
  over: Partial<SenderIdentity> = {}
): SenderIdentity => ({
  id,
  email: `${id}@acme.xyz`,
  name: `Name ${id}`,
  domain: "acme.xyz",
  dkim: true,
  spf: true,
  status: "verified",
  isDefault: false,
  ...over,
});

const listKey = senderIdentitiesKeys.list("org_1");

function renderCard() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const invalidate = vi.spyOn(client, "invalidateQueries");
  render(
    <QueryClientProvider client={client}>
      <SenderIdentitiesCard />
    </QueryClientProvider>
  );
  return { client, invalidate };
}

const rowOf = (email: string) => {
  const li = screen.getByText(email).closest("li");
  if (!li) throw new Error(`no row for ${email}`);
  return within(li);
};

const invalidatedKeys = (
  invalidate: MockInstance<QueryClient["invalidateQueries"]>
) =>
  invalidate.mock.calls.map(
    ([filters]) => (filters as { queryKey: unknown }).queryKey
  );

const openAddForm = async () => {
  fireEvent.click(await screen.findByRole("button", { name: "Add sender" }));
  return {
    email: screen.getByPlaceholderText("hello@yourdomain.com"),
    name: screen.getByPlaceholderText("Display name (optional)"),
  };
};

const addForm = () => {
  const form = screen
    .getByPlaceholderText("hello@yourdomain.com")
    .closest("form");
  if (!form) throw new Error("no add form");
  return within(form);
};

beforeEach(() => {
  vi.clearAllMocks();
  org.id = "org_1";
  api.listSenderIdentities.mockResolvedValue([sender("s1")]);
});

describe("SenderIdentitiesCard list", () => {
  it("shows no empty state while the list is loading", () => {
    api.listSenderIdentities.mockReturnValue(new Promise(() => undefined));
    renderCard();

    expect(screen.getByText("Sender addresses")).toBeInTheDocument();
    expect(screen.queryByText("No senders yet")).toBeNull();
    expect(screen.queryByRole("listitem")).toBeNull();
  });

  it("lists senders with their name, default badge and status", async () => {
    api.listSenderIdentities.mockResolvedValue([
      sender("s1", { isDefault: true }),
      sender("s2", { name: "", status: "pending" }),
      sender("s3", { status: "failed" }),
    ]);
    renderCard();

    expect(await screen.findByText("s1@acme.xyz")).toBeInTheDocument();
    expect(rowOf("s1@acme.xyz").getByText("Default")).toBeInTheDocument();
    expect(rowOf("s1@acme.xyz").getByText("Verified")).toBeInTheDocument();
    expect(rowOf("s1@acme.xyz").getByText("Name s1")).toBeInTheDocument();
    expect(rowOf("s2@acme.xyz").getByText("Pending")).toBeInTheDocument();
    expect(
      rowOf("s2@acme.xyz").getByText("No display name")
    ).toBeInTheDocument();
    expect(rowOf("s2@acme.xyz").queryByText("Default")).toBeNull();
    expect(rowOf("s3@acme.xyz").getByText("Failed")).toBeInTheDocument();
  });

  it("offers Make default only on a verified sender that is not the default", async () => {
    api.listSenderIdentities.mockResolvedValue([
      sender("s1", { isDefault: true }),
      sender("s2"),
      sender("s3", { status: "pending" }),
    ]);
    renderCard();
    await screen.findByText("s1@acme.xyz");

    const names = (email: string) =>
      rowOf(email)
        .getAllByRole("button")
        .map((b) => b.textContent);
    expect(names("s1@acme.xyz")).toEqual(["Rename", "Remove"]);
    expect(names("s2@acme.xyz")).toEqual(["Make default", "Rename", "Remove"]);
    expect(names("s3@acme.xyz")).toEqual(["Recheck", "Rename", "Remove"]);
  });

  it("shows the empty state with a link to verify domains", async () => {
    api.listSenderIdentities.mockResolvedValue([]);
    renderCard();

    expect(await screen.findByText("No senders yet")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Integrations → Channels → Email" })
    ).toHaveAttribute("href", "/integrations?tab=channels&channel=email");
  });

  it("shows an error with Retry, not the empty state, when the load fails", async () => {
    api.listSenderIdentities.mockRejectedValue(new Error("down"));
    renderCard();

    expect(
      await screen.findByText(/Couldn't load your sender addresses/)
    ).toBeInTheDocument();
    expect(screen.queryByText("No senders yet")).toBeNull();
    expect(toast.error).not.toHaveBeenCalled();

    api.listSenderIdentities.mockResolvedValue([sender("s1")]);
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByText("s1@acme.xyz")).toBeInTheDocument();
    expect(
      screen.queryByText(/Couldn't load your sender addresses/)
    ).toBeNull();
    expect(api.listSenderIdentities).toHaveBeenCalledTimes(2);
  });

  it("without an organization disables Add sender and never fetches", async () => {
    org.id = null;
    renderCard();

    expect(await screen.findByText("No senders yet")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add sender" })).toBeDisabled();
    expect(api.listSenderIdentities).not.toHaveBeenCalled();
  });

  it("pages senders five at a time", async () => {
    api.listSenderIdentities.mockResolvedValue(
      ["s1", "s2", "s3", "s4", "s5", "s6"].map((id) => sender(id))
    );
    renderCard();

    expect(await screen.findByText("1-5 of 6 senders")).toBeInTheDocument();
    expect(screen.queryByText("s6@acme.xyz")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByText("s6@acme.xyz")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
  });
});

describe("SenderIdentitiesCard add", () => {
  it("creates a sender with the trimmed, lower-cased email and trimmed name", async () => {
    api.createSenderIdentity.mockResolvedValue({});
    const { invalidate } = renderCard();
    const fields = await openAddForm();

    fireEvent.change(fields.email, { target: { value: " Hello@Acme.XYZ " } });
    fireEvent.change(fields.name, { target: { value: "  Acme Team " } });
    fireEvent.click(addForm().getByRole("button", { name: "Add sender" }));

    await waitFor(() => {
      expect(api.createSenderIdentity).toHaveBeenCalledWith(
        { email: "hello@acme.xyz", name: "Acme Team" },
        "org_1"
      );
    });
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Sender added")
    );
    expect(invalidatedKeys(invalidate)).toContainEqual(listKey);
    await waitFor(() =>
      expect(screen.queryByPlaceholderText("hello@yourdomain.com")).toBeNull()
    );
  });

  it("sends no name at all when the display name is left blank", async () => {
    api.createSenderIdentity.mockResolvedValue({});
    renderCard();
    const fields = await openAddForm();

    fireEvent.change(fields.email, { target: { value: "hello@acme.xyz" } });
    fireEvent.change(fields.name, { target: { value: "   " } });
    fireEvent.click(addForm().getByRole("button", { name: "Add sender" }));

    await waitFor(() => expect(api.createSenderIdentity).toHaveBeenCalled());
    const [[body, orgId]] = api.createSenderIdentity.mock.calls;
    expect(body.email).toBe("hello@acme.xyz");
    expect(body.name).toBeUndefined();
    expect(orgId).toBe("org_1");
  });

  it("hides the empty state while the add form is open on an empty list", async () => {
    api.listSenderIdentities.mockResolvedValue([]);
    renderCard();
    await screen.findByText("No senders yet");

    fireEvent.click(screen.getByRole("button", { name: "Add sender" }));

    expect(screen.queryByText("No senders yet")).toBeNull();
    expect(
      screen.getByPlaceholderText("hello@yourdomain.com")
    ).toBeInTheDocument();
  });

  it("refuses an email without a dot in its domain and keeps the form", async () => {
    const { invalidate } = renderCard();
    const fields = await openAddForm();

    // Passes the browser's own type=email check, fails the card's.
    fireEvent.change(fields.email, { target: { value: "hello@acme" } });
    fireEvent.click(addForm().getByRole("button", { name: "Add sender" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Enter a valid email on a verified domain"
      )
    );
    expect(api.createSenderIdentity).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
    expect(screen.getByPlaceholderText("hello@yourdomain.com")).toHaveValue(
      "hello@acme"
    );
  });

  it("keeps the form and toasts the message, writing nothing, when the add fails", async () => {
    api.createSenderIdentity.mockRejectedValue(
      new Error("Domain not verified")
    );
    const { invalidate } = renderCard();
    const fields = await openAddForm();

    fireEvent.change(fields.email, { target: { value: "hello@acme.xyz" } });
    fireEvent.click(addForm().getByRole("button", { name: "Add sender" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Domain not verified")
    );
    expect(toast.success).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
    expect(screen.getByPlaceholderText("hello@yourdomain.com")).toHaveValue(
      "hello@acme.xyz"
    );
  });

  it("uses a generic message when the add fails without an Error", async () => {
    api.createSenderIdentity.mockRejectedValue("nope");
    renderCard();
    const fields = await openAddForm();

    fireEvent.change(fields.email, { target: { value: "hello@acme.xyz" } });
    fireEvent.click(addForm().getByRole("button", { name: "Add sender" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Failed to add sender")
    );
  });

  it("shows Adding and disables the button while in flight", async () => {
    let finish: (value: unknown) => void = () => undefined;
    api.createSenderIdentity.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      })
    );
    renderCard();
    const fields = await openAddForm();

    fireEvent.change(fields.email, { target: { value: "hello@acme.xyz" } });
    fireEvent.click(addForm().getByRole("button", { name: "Add sender" }));

    expect(
      await screen.findByRole("button", { name: "Adding…" })
    ).toBeDisabled();
    finish({});
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Sender added")
    );
  });

  it("closes the form on Cancel without calling the service", async () => {
    renderCard();
    await openAddForm();

    fireEvent.click(addForm().getByRole("button", { name: "Cancel" }));

    expect(screen.queryByPlaceholderText("hello@yourdomain.com")).toBeNull();
    expect(api.createSenderIdentity).not.toHaveBeenCalled();
  });

  it("clears what was typed when the form is cancelled", async () => {
    renderCard();
    const { email, name } = await openAddForm();

    fireEvent.change(email, { target: { value: "half@acme.xyz" } });
    fireEvent.change(name, { target: { value: "Half" } });
    fireEvent.click(addForm().getByRole("button", { name: "Cancel" }));

    const reopened = await openAddForm();
    expect(reopened.email).toHaveValue("");
    expect(reopened.name).toHaveValue("");
  });
});

describe("SenderIdentitiesCard row actions", () => {
  beforeEach(() => {
    api.listSenderIdentities.mockResolvedValue([
      sender("s1", { isDefault: true }),
      sender("s2"),
      sender("s3", { status: "pending" }),
    ]);
  });

  it("makes a verified sender the default and refreshes the list", async () => {
    api.setDefaultSenderIdentity.mockResolvedValue({});
    const { invalidate } = renderCard();
    await screen.findByText("s2@acme.xyz");

    fireEvent.click(
      rowOf("s2@acme.xyz").getByRole("button", { name: "Make default" })
    );

    await waitFor(() => {
      expect(api.setDefaultSenderIdentity).toHaveBeenCalledWith("s2", "org_1");
    });
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Default sender updated")
    );
    expect(invalidatedKeys(invalidate)).toContainEqual(listKey);
  });

  it("toasts and does not refresh when making a default fails", async () => {
    api.setDefaultSenderIdentity.mockRejectedValue(new Error("Not verified"));
    const { invalidate } = renderCard();
    await screen.findByText("s2@acme.xyz");

    fireEvent.click(
      rowOf("s2@acme.xyz").getByRole("button", { name: "Make default" })
    );

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Not verified")
    );
    expect(toast.success).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
  });

  it("rechecks an unverified sender and refreshes the list", async () => {
    api.recheckSenderIdentity.mockResolvedValue({});
    const { invalidate } = renderCard();
    await screen.findByText("s3@acme.xyz");

    fireEvent.click(
      rowOf("s3@acme.xyz").getByRole("button", { name: "Recheck" })
    );

    await waitFor(() => {
      expect(api.recheckSenderIdentity).toHaveBeenCalledWith("s3", "org_1");
    });
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Recheck started")
    );
    expect(invalidatedKeys(invalidate)).toContainEqual(listKey);
  });

  it("uses a generic message when a recheck fails without an Error", async () => {
    api.recheckSenderIdentity.mockRejectedValue(undefined);
    renderCard();
    await screen.findByText("s3@acme.xyz");

    fireEvent.click(
      rowOf("s3@acme.xyz").getByRole("button", { name: "Recheck" })
    );

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Failed to recheck")
    );
  });

  const clickRemove = () =>
    fireEvent.click(
      rowOf("s2@acme.xyz").getByRole("button", { name: "Remove" })
    );
  const dialog = async () => within(await screen.findByRole("alertdialog"));
  const press = async (name: string) =>
    fireEvent.click((await dialog()).getByRole("button", { name }));

  it("asks first, naming the sender, and removes nothing until Confirm", async () => {
    api.deleteSenderIdentity.mockResolvedValue({});
    const { invalidate } = renderCard();
    await screen.findByText("s2@acme.xyz");

    clickRemove();

    expect(
      (await dialog()).getByText("Remove s2@acme.xyz?")
    ).toBeInTheDocument();
    expect(api.deleteSenderIdentity).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();

    await press("Remove");

    await waitFor(() => {
      expect(api.deleteSenderIdentity).toHaveBeenCalledWith("s2", "org_1");
    });
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Sender removed")
    );
    expect(invalidatedKeys(invalidate)).toContainEqual(listKey);
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });

  it("closes on Cancel or Escape without removing", async () => {
    renderCard();
    await screen.findByText("s2@acme.xyz");

    clickRemove();
    await press("Cancel");
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());

    clickRemove();
    fireEvent.keyDown(await screen.findByRole("alertdialog"), {
      key: "Escape",
    });
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());

    expect(api.deleteSenderIdentity).not.toHaveBeenCalled();
  });

  it("keeps the sender and the confirm open, and toasts, when removal fails", async () => {
    api.deleteSenderIdentity.mockRejectedValue(new Error("In use"));
    const { invalidate } = renderCard();
    await screen.findByText("s2@acme.xyz");

    clickRemove();
    await press("Remove");

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("In use"));
    expect(toast.success).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
    expect(screen.getByText("s2@acme.xyz")).toBeInTheDocument();
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it("disables Confirm, and every row's Remove, while a removal is in flight", async () => {
    api.deleteSenderIdentity.mockReturnValue(new Promise(() => undefined));
    renderCard();
    await screen.findByText("s2@acme.xyz");

    clickRemove();
    await press("Remove");

    await waitFor(async () =>
      expect(
        (await dialog()).getByRole("button", { name: "Remove" })
      ).toBeDisabled()
    );
    // Behind the modal, so hidden from the accessibility tree.
    for (const email of ["s1@acme.xyz", "s2@acme.xyz", "s3@acme.xyz"]) {
      expect(
        rowOf(email).getByRole("button", { name: "Remove", hidden: true })
      ).toBeDisabled();
    }
    expect(api.deleteSenderIdentity).toHaveBeenCalledTimes(1);
  });
});

describe("SenderIdentitiesCard rename", () => {
  beforeEach(() => {
    api.listSenderIdentities.mockResolvedValue([
      sender("s1", { name: "Sales" }),
      sender("s2", { name: "" }),
    ]);
  });

  const startRename = async (email: string) => {
    await screen.findByText(email);
    fireEvent.click(rowOf(email).getByRole("button", { name: "Rename" }));
    return screen.getByLabelText(`Display name for ${email}`);
  };

  it("opens an inline field with the current name, and Save waits for a change", async () => {
    renderCard();
    const input = await startRename("s1@acme.xyz");

    expect(input).toHaveValue("Sales");
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    fireEvent.change(input, { target: { value: "Sales  " } });
    // Trailing space only: still the same name.
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    fireEvent.change(input, { target: { value: "Support" } });
    expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
  });

  it("opens empty for a sender with no name, with Save disabled", async () => {
    renderCard();
    const input = await startRename("s2@acme.xyz");

    expect(input).toHaveValue("");
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });

  it("saves the new name, refreshes senders and campaigns and closes the field", async () => {
    api.renameSenderIdentity.mockResolvedValue({});
    const { invalidate } = renderCard();
    const input = await startRename("s1@acme.xyz");

    fireEvent.change(input, { target: { value: "Support" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(api.renameSenderIdentity).toHaveBeenCalledWith(
        "s1",
        "Support",
        "org_1"
      );
    });
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Sender name updated")
    );
    expect(invalidatedKeys(invalidate)).toEqual(
      expect.arrayContaining([listKey, campaignKeys.all])
    );
    expect(screen.queryByLabelText("Display name for s1@acme.xyz")).toBeNull();
  });

  it("sends an empty string to clear a name", async () => {
    api.renameSenderIdentity.mockResolvedValue({});
    renderCard();
    const input = await startRename("s1@acme.xyz");

    fireEvent.change(input, { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(api.renameSenderIdentity).toHaveBeenCalledWith("s1", "", "org_1");
    });
  });

  it("keeps the field open, toasts and refreshes nothing when the rename fails", async () => {
    api.renameSenderIdentity.mockRejectedValue(new Error("Name too long"));
    const { invalidate } = renderCard();
    const input = await startRename("s1@acme.xyz");

    fireEvent.change(input, { target: { value: "Support" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Name too long")
    );
    expect(toast.success).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Display name for s1@acme.xyz")).toHaveValue(
      "Support"
    );
  });

  it("cancels with the Cancel button or Escape without calling the service", async () => {
    renderCard();
    const input = await startRename("s1@acme.xyz");

    fireEvent.change(input, { target: { value: "Support" } });
    fireEvent.click(
      rowOf("s1@acme.xyz").getByRole("button", { name: "Cancel" })
    );
    expect(screen.queryByLabelText("Display name for s1@acme.xyz")).toBeNull();
    expect(rowOf("s1@acme.xyz").getByText("Sales")).toBeInTheDocument();

    const again = await startRename("s1@acme.xyz");
    expect(again).toHaveValue("Sales");
    fireEvent.keyDown(again, { key: "Escape" });
    expect(screen.queryByLabelText("Display name for s1@acme.xyz")).toBeNull();
    expect(api.renameSenderIdentity).not.toHaveBeenCalled();
  });

  it("limits the display name to 78 characters", async () => {
    renderCard();
    const input = await startRename("s1@acme.xyz");

    expect(input).toHaveAttribute("maxlength", "78");
  });
});
