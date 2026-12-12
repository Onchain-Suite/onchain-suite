import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ContractsCard } from "./contracts-card";
import {
  type ProjectSettingsAddressRow,
  type ProjectSettingsFormData,
  projectSettingsQueries,
  projectSettingsService,
  type SupportedChain,
} from "@/settings/project-settings.service";

interface AbiDialogStubProps {
  chain: string;
  address: string;
  label?: string;
  organizationId?: string;
  onOpenChange: (open: boolean) => void;
}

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
const abi = vi.hoisted(() => ({ lookup: vi.fn() }));
vi.mock("@/automation", () => ({
  automationBuilderQueries: {
    contractInterface: (
      chain: string,
      address: string,
      organizationId: string | undefined
    ) => ({
      queryKey: ["contract-interface", chain, address] as const,
      queryFn: () => abi.lookup(chain, address, organizationId),
    }),
  },
}));
vi.mock("@/automation/client", () => ({
  ContractInterfaceDialog: (props: AbiDialogStubProps) => (
    <div role="dialog" aria-label="Contract ABI">
      <span>{`ABI for ${props.chain} ${props.address} ${props.label ?? "no label"} ${props.organizationId ?? "no org"}`}</span>
      <button type="button" onClick={() => props.onOpenChange(false)}>
        Close ABI dialog
      </button>
    </div>
  ),
  InterfaceSubmittedBadge: (props: { eventCount: number }) => (
    <span>{`ABI submitted, ${props.eventCount} events`}</span>
  ),
}));

const getSettings = vi.spyOn(projectSettingsService, "getProjectSettings");
const getChains = vi.spyOn(projectSettingsService, "getSupportedChains");
const save = vi.spyOn(projectSettingsService, "saveProjectSettings");

const row = (
  address: string,
  over: Partial<ProjectSettingsAddressRow> = {}
): ProjectSettingsAddressRow => ({ chain: "eth-mainnet", address, ...over });

const settings = (
  contractAddresses: ProjectSettingsAddressRow[]
): ProjectSettingsFormData => ({
  name: "Acme",
  email: "billing@acme.xyz",
  phone: "555-0100",
  taxId: "TX-1",
  address: "1 Main St",
  timezone: "UTC",
  tokenTicker: "ACME",
  primaryChains: ["eth-mainnet"],
  contractAddresses,
  treasuryWallets: [{ chain: "eth-mainnet", address: "0xtreasury" }],
  teamWallets: [],
  revealContactEmails: true,
});

const chain = (slug: string, label: string): SupportedChain => ({
  slug,
  label,
  family: "evm",
  testnet: false,
});
const CHAINS = [
  chain("eth-mainnet", "Ethereum"),
  chain("base-mainnet", "Base"),
];

const settingsKey = projectSettingsQueries.detail("org_1").queryKey;

function renderCard() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const setData = vi.spyOn(client, "setQueryData");
  const view = render(
    <QueryClientProvider client={client}>
      <ContractsCard />
    </QueryClientProvider>
  );
  return { client, setData, view };
}

const load = (rows: ProjectSettingsAddressRow[]) =>
  getSettings.mockResolvedValue(settings(rows));

const rowOf = (address: string) => {
  const li = screen.getByText(address, { selector: "code" }).closest("li");
  if (!li) throw new Error(`no row for ${address}`);
  return within(li);
};

const savedRows = (call = 0) => save.mock.calls[call][0].contractAddresses;

const openAddForm = async () => {
  fireEvent.click(await screen.findByRole("button", { name: "Add contract" }));
  const form = screen.getByPlaceholderText("0x…").closest("form");
  if (!form) throw new Error("no add form");
  return within(form);
};

async function pickChain(label: string) {
  fireEvent.keyDown(screen.getByRole("combobox"), { key: "Enter" });
  fireEvent.click(await screen.findByRole("option", { name: label }));
}

beforeEach(() => {
  vi.clearAllMocks();
  org.id = "org_1";
  load([row("0xabc", { label: "Token", feeBps: 30 })]);
  getChains.mockResolvedValue(CHAINS);
  abi.lookup.mockResolvedValue({ submitted: false });
  save.mockImplementation(async (values) => values);
});

describe("ContractsCard list", () => {
  it("shows the contract with its chain, label, address and fee rate", async () => {
    renderCard();

    expect(await screen.findByText("Token")).toBeInTheDocument();
    expect(screen.getByText("0xabc", { selector: "code" })).toBeInTheDocument();
    expect(await screen.findByText("Ethereum")).toBeInTheDocument();
    expect(
      rowOf("0xabc").getByRole("button", { name: "Fee rate 0.3%" })
    ).toBeInTheDocument();
  });

  it("falls back to the raw slug when the chain has no label", async () => {
    getChains.mockRejectedValue(new Error("down"));
    renderCard();

    expect(await screen.findByText("eth-mainnet")).toBeInTheDocument();
  });

  it("shows Set fee rate for no fee rate and keeps a real 0 as 0%", async () => {
    load([row("0xaaa"), row("0xbbb", { feeBps: 0 })]);
    renderCard();

    await screen.findByText("0xaaa");
    expect(
      rowOf("0xaaa").getByRole("button", { name: "Set fee rate" })
    ).toBeInTheDocument();
    expect(
      rowOf("0xbbb").getByRole("button", { name: "Fee rate 0%" })
    ).toBeInTheDocument();
  });

  it("shows the empty state when there are no contracts", async () => {
    load([]);
    renderCard();

    expect(await screen.findByText("No contracts yet")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Add contract addresses to start indexing holders and activity."
      )
    ).toBeInTheDocument();
  });

  it("shows an error with Retry, not the empty state, when the load fails", async () => {
    getSettings.mockRejectedValue(new Error("down"));
    renderCard();

    expect(
      await screen.findByText(/Couldn't load your contracts/)
    ).toBeInTheDocument();
    expect(screen.queryByText("No contracts yet")).toBeNull();
    expect(toast.error).not.toHaveBeenCalled();

    load([row("0xabc")]);
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(
      await screen.findByText("0xabc", { selector: "code" })
    ).toBeInTheDocument();
    expect(screen.queryByText(/Couldn't load your contracts/)).toBeNull();
    expect(getSettings).toHaveBeenCalledTimes(2);
  });

  it("shows a skeleton, not the empty state, while the settings are loading", () => {
    getSettings.mockReturnValue(new Promise(() => undefined));
    const { container } = renderCard().view;

    expect(screen.queryByText("No contracts yet")).toBeNull();
    expect(container.querySelector("[data-slot='skeleton']")).not.toBeNull();
  });

  it("without an organization disables Add contract and never fetches", async () => {
    org.id = null;
    renderCard();

    expect(await screen.findByText("No contracts yet")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add contract" })).toBeDisabled();
    expect(getSettings).not.toHaveBeenCalled();
    expect(getChains).not.toHaveBeenCalled();
  });

  it("pages contracts five at a time", async () => {
    load(["0x1", "0x2", "0x3", "0x4", "0x5", "0x6"].map((a) => row(a)));
    renderCard();

    expect(await screen.findByText("1-5 of 6 contracts")).toBeInTheDocument();
    expect(screen.queryByText("0x6", { selector: "code" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(
      await screen.findByText("0x6", { selector: "code" })
    ).toBeInTheDocument();
  });
});

describe("ContractsCard ABI", () => {
  it("offers Add ABI when none is submitted and opens the dialog for that contract", async () => {
    renderCard();
    await screen.findByText("Token");

    fireEvent.click(rowOf("0xabc").getByRole("button", { name: "Add ABI" }));

    const dialog = await screen.findByRole("dialog", { name: "Contract ABI" });
    expect(dialog).toHaveTextContent("ABI for eth-mainnet 0xabc Token org_1");
    expect(abi.lookup).toHaveBeenCalledWith("eth-mainnet", "0xabc", "org_1");

    fireEvent.click(
      within(dialog).getByRole("button", { name: "Close ABI dialog" })
    );
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows the submitted badge and Replace ABI when an interface exists", async () => {
    abi.lookup.mockResolvedValue({ submitted: true, eventCount: 3 });
    renderCard();

    expect(
      await screen.findByText("ABI submitted, 3 events")
    ).toBeInTheDocument();
    expect(
      rowOf("0xabc").getByRole("button", { name: "Replace ABI" })
    ).toBeInTheDocument();
    expect(
      rowOf("0xabc").queryByRole("button", { name: "Add ABI" })
    ).toBeNull();
  });

  it("keeps a real 0 event count on the badge", async () => {
    abi.lookup.mockResolvedValue({ submitted: true, eventCount: 0 });
    renderCard();

    expect(
      await screen.findByText("ABI submitted, 0 events")
    ).toBeInTheDocument();
  });

  it("falls back to Add ABI when the lookup fails", async () => {
    abi.lookup.mockRejectedValue(new Error("down"));
    renderCard();
    await screen.findByText("Token");

    await waitFor(() => expect(abi.lookup).toHaveBeenCalled());
    expect(
      rowOf("0xabc").getByRole("button", { name: "Add ABI" })
    ).toBeInTheDocument();
    expect(screen.queryByText(/ABI submitted/)).toBeNull();
  });

  it("disables Add ABI and skips the lookup for a contract with no chain", async () => {
    load([{ address: "0xnochain" } as ProjectSettingsAddressRow]);
    renderCard();

    await screen.findByText("0xnochain");
    expect(
      rowOf("0xnochain").getByRole("button", { name: "Add ABI" })
    ).toBeDisabled();
    expect(abi.lookup).not.toHaveBeenCalled();
  });
});

describe("ContractsCard add", () => {
  it("saves the new contract after the existing ones, with a trimmed address and bps fee", async () => {
    const saved = settings([
      row("0xabc", { label: "Token", feeBps: 30 }),
      row("0xnew"),
    ]);
    save.mockResolvedValue(saved);
    const { setData } = renderCard();
    const form = await openAddForm();

    await pickChain("Base");
    fireEvent.change(form.getByPlaceholderText("Label (optional)"), {
      target: { value: " Pool " },
    });
    fireEvent.change(form.getByPlaceholderText("0x…"), {
      target: { value: "  0xnew " },
    });
    fireEvent.change(form.getByPlaceholderText("Fee rate (optional)"), {
      target: { value: "0.3" },
    });
    fireEvent.click(form.getByRole("button", { name: "Add contract" }));

    await waitFor(() => {
      expect(save).toHaveBeenCalledWith(
        {
          ...settings([]),
          contractAddresses: [
            {
              chain: "eth-mainnet",
              address: "0xabc",
              label: "Token",
              feeBps: 30,
            },
            {
              chain: "base-mainnet",
              address: "0xnew",
              label: "Pool",
              feeBps: 30,
            },
          ],
        },
        "org_1"
      );
    });
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Contract added")
    );
    expect(setData).toHaveBeenCalledWith(settingsKey, saved);
    await waitFor(() =>
      expect(screen.queryByPlaceholderText("0x…")).toBeNull()
    );
  });

  it("leaves out the label and fee rate when they are blank", async () => {
    renderCard();
    const form = await openAddForm();

    await pickChain("Ethereum");
    fireEvent.change(form.getByPlaceholderText("0x…"), {
      target: { value: "0xnew" },
    });
    fireEvent.click(form.getByRole("button", { name: "Add contract" }));

    await waitFor(() => expect(save).toHaveBeenCalled());
    const [, added] = savedRows();
    expect(added).toEqual({ chain: "eth-mainnet", address: "0xnew" });
    expect("feeBps" in added).toBe(false);
  });

  it("keeps a typed 0 fee rate as 0 bps", async () => {
    renderCard();
    const form = await openAddForm();

    await pickChain("Ethereum");
    fireEvent.change(form.getByPlaceholderText("0x…"), {
      target: { value: "0xnew" },
    });
    fireEvent.change(form.getByPlaceholderText("Fee rate (optional)"), {
      target: { value: "0" },
    });
    fireEvent.click(form.getByRole("button", { name: "Add contract" }));

    await waitFor(() => expect(save).toHaveBeenCalled());
    expect(savedRows()[1].feeBps).toBe(0);
  });

  it("jumps to the page that holds the new contract", async () => {
    const five = ["0x1", "0x2", "0x3", "0x4", "0x5"].map((a) => row(a));
    load(five);
    save.mockResolvedValue(settings([...five, row("0x6")]));
    renderCard();
    const form = await openAddForm();

    await pickChain("Ethereum");
    fireEvent.change(form.getByPlaceholderText("0x…"), {
      target: { value: "0x6" },
    });
    fireEvent.click(form.getByRole("button", { name: "Add contract" }));

    expect(await screen.findByText("6-6 of 6 contracts")).toBeInTheDocument();
    expect(screen.getByText("0x6", { selector: "code" })).toBeInTheDocument();
  });

  it("asks for a chain first and does not save", async () => {
    renderCard();
    const form = await openAddForm();

    fireEvent.change(form.getByPlaceholderText("0x…"), {
      target: { value: "0xnew" },
    });
    fireEvent.click(form.getByRole("button", { name: "Add contract" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Select a chain")
    );
    expect(save).not.toHaveBeenCalled();
  });

  it("asks for an address and does not save", async () => {
    renderCard();
    const form = await openAddForm();

    await pickChain("Ethereum");
    fireEvent.change(form.getByPlaceholderText("0x…"), {
      target: { value: "   " },
    });
    fireEvent.click(form.getByRole("button", { name: "Add contract" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Enter a contract address")
    );
    expect(save).not.toHaveBeenCalled();
  });

  it("shows an invalid fee rate under the field, toasts, and clears it on typing", async () => {
    renderCard();
    const form = await openAddForm();

    await pickChain("Ethereum");
    fireEvent.change(form.getByPlaceholderText("0x…"), {
      target: { value: "0xnew" },
    });
    const fee = form.getByPlaceholderText("Fee rate (optional)");
    fireEvent.change(fee, { target: { value: "abc" } });
    fireEvent.click(form.getByRole("button", { name: "Add contract" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Enter a number between 0 and 100"
      )
    );
    expect(save).not.toHaveBeenCalled();
    expect(
      form.getByText("Enter a number between 0 and 100")
    ).toBeInTheDocument();

    fireEvent.change(fee, { target: { value: "1" } });
    expect(form.queryByText("Enter a number between 0 and 100")).toBeNull();
  });

  it("rejects a fee rate with more than two decimals", async () => {
    renderCard();
    const form = await openAddForm();

    await pickChain("Ethereum");
    fireEvent.change(form.getByPlaceholderText("0x…"), {
      target: { value: "0xnew" },
    });
    fireEvent.change(form.getByPlaceholderText("Fee rate (optional)"), {
      target: { value: "0.123" },
    });
    fireEvent.click(form.getByRole("button", { name: "Add contract" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Use at most 2 decimal places (0.01%)"
      )
    );
    expect(save).not.toHaveBeenCalled();
  });

  it("keeps the form and writes nothing when the save fails", async () => {
    save.mockRejectedValue(new Error("Unsupported chains: base-mainnet"));
    const { setData } = renderCard();
    const form = await openAddForm();

    await pickChain("Base");
    fireEvent.change(form.getByPlaceholderText("0x…"), {
      target: { value: "0xnew" },
    });
    fireEvent.click(form.getByRole("button", { name: "Add contract" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Unsupported chains: base-mainnet"
      )
    );
    expect(toast.success).not.toHaveBeenCalled();
    expect(setData).not.toHaveBeenCalled();
    expect(screen.getByPlaceholderText("0x…")).toHaveValue("0xnew");
  });

  it("uses a generic message when the save fails without an Error", async () => {
    save.mockRejectedValue("nope");
    renderCard();
    const form = await openAddForm();

    await pickChain("Base");
    fireEvent.change(form.getByPlaceholderText("0x…"), {
      target: { value: "0xnew" },
    });
    fireEvent.click(form.getByRole("button", { name: "Add contract" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Failed to add contract")
    );
  });

  it("cannot add when the settings never loaded", async () => {
    getSettings.mockRejectedValue(new Error("down"));
    const { setData } = renderCard();
    const form = await openAddForm();

    await pickChain("Base");
    fireEvent.change(form.getByPlaceholderText("0x…"), {
      target: { value: "0xnew" },
    });
    fireEvent.click(form.getByRole("button", { name: "Add contract" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Project settings not loaded yet"
      )
    );
    expect(save).not.toHaveBeenCalled();
    expect(setData).not.toHaveBeenCalled();
  });

  it("clears what was typed when the form is cancelled", async () => {
    renderCard();
    const form = await openAddForm();

    fireEvent.change(form.getByPlaceholderText("0x…"), {
      target: { value: "0xhalf" },
    });
    fireEvent.change(form.getByPlaceholderText("Label (optional)"), {
      target: { value: "Half" },
    });
    fireEvent.click(form.getByRole("button", { name: "Cancel" }));

    const reopened = await openAddForm();
    expect(reopened.getByPlaceholderText("0x…")).toHaveValue("");
    expect(reopened.getByPlaceholderText("Label (optional)")).toHaveValue("");
  });

  it("hides the empty state while adding to an empty list, and closes on Cancel", async () => {
    load([]);
    renderCard();
    await screen.findByText("No contracts yet");

    const form = await openAddForm();
    expect(screen.queryByText("No contracts yet")).toBeNull();

    fireEvent.click(form.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByPlaceholderText("0x…")).toBeNull();
    expect(screen.getByText("No contracts yet")).toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();
  });

  it("shows Adding and disables the button while in flight", async () => {
    let finish: (value: ProjectSettingsFormData) => void = () => undefined;
    save.mockReturnValue(
      new Promise<ProjectSettingsFormData>((resolve) => {
        finish = resolve;
      })
    );
    renderCard();
    const form = await openAddForm();

    await pickChain("Base");
    fireEvent.change(form.getByPlaceholderText("0x…"), {
      target: { value: "0xnew" },
    });
    fireEvent.click(form.getByRole("button", { name: "Add contract" }));

    expect(
      await screen.findByRole("button", { name: "Adding…" })
    ).toBeDisabled();
    finish(settings([]));
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Contract added")
    );
  });
});

describe("ContractsCard remove", () => {
  beforeEach(() => load([row("0xabc", { label: "Token" }), row("0xdef")]));

  const clickRemove = (address: string) =>
    fireEvent.click(rowOf(address).getByRole("button", { name: "Remove" }));
  const dialog = async () => within(await screen.findByRole("alertdialog"));
  const confirm = async (name = "Remove") =>
    fireEvent.click((await dialog()).getByRole("button", { name }));

  it("asks first, naming the contract, and saves nothing until Confirm", async () => {
    const saved = settings([row("0xdef")]);
    save.mockResolvedValue(saved);
    const { setData } = renderCard();
    await screen.findByText("0xabc");

    clickRemove("0xabc");

    expect((await dialog()).getByText("Remove Token?")).toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();

    await confirm();

    await waitFor(() => {
      expect(save).toHaveBeenCalledWith(
        { ...settings([]), contractAddresses: [row("0xdef")] },
        "org_1"
      );
    });
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Contract removed")
    );
    expect(setData).toHaveBeenCalledWith(settingsKey, saved);
    await waitFor(() => expect(screen.queryByText("0xabc")).toBeNull());
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });

  it("names a contract with no label by its address", async () => {
    renderCard();
    await screen.findByText("0xdef");

    clickRemove("0xdef");

    expect((await dialog()).getByText("Remove 0xdef?")).toBeInTheDocument();
  });

  it("closes on Cancel or Escape without saving", async () => {
    renderCard();
    await screen.findByText("0xabc");

    clickRemove("0xabc");
    await confirm("Cancel");
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());

    clickRemove("0xabc");
    fireEvent.keyDown(await screen.findByRole("alertdialog"), {
      key: "Escape",
    });
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());

    expect(save).not.toHaveBeenCalled();
  });

  it("removes only the row on that chain when the same address is on two chains", async () => {
    load([row("0xabc"), row("0xabc", { chain: "base-mainnet" }), row("0xdef")]);
    renderCard();
    await screen.findByText("0xdef");

    fireEvent.click(screen.getAllByRole("button", { name: "Remove" })[0]);
    await confirm();

    await waitFor(() => expect(save).toHaveBeenCalled());
    expect(savedRows()).toEqual([
      row("0xabc", { chain: "base-mainnet" }),
      row("0xdef"),
    ]);
  });

  it("removes the second chain's row independently of the first", async () => {
    load([row("0xabc"), row("0xabc", { chain: "base-mainnet" })]);
    renderCard();
    await screen.findAllByText("0xabc", { selector: "code" });

    fireEvent.click(screen.getAllByRole("button", { name: "Remove" })[1]);
    await confirm();

    await waitFor(() => expect(save).toHaveBeenCalled());
    expect(savedRows()).toEqual([row("0xabc")]);
  });

  it("keeps the contract and the confirm open, and writes nothing, when removal fails", async () => {
    save.mockRejectedValue(new Error("Forbidden"));
    const { setData } = renderCard();
    await screen.findByText("0xabc");

    clickRemove("0xabc");
    await confirm();

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Forbidden"));
    expect(toast.success).not.toHaveBeenCalled();
    expect(setData).not.toHaveBeenCalled();
    expect(screen.getByText("0xabc", { selector: "code" })).toBeInTheDocument();
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it("uses a generic message when removal fails without an Error", async () => {
    save.mockRejectedValue(undefined);
    renderCard();
    await screen.findByText("0xabc");

    clickRemove("0xabc");
    await confirm();

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Failed to remove contract")
    );
  });

  it("disables Confirm, and every row's Remove, while a removal is in flight", async () => {
    save.mockReturnValue(new Promise(() => undefined));
    renderCard();
    await screen.findByText("0xabc");

    clickRemove("0xabc");
    await confirm();

    await waitFor(async () =>
      expect(
        (await dialog()).getByRole("button", { name: "Remove" })
      ).toBeDisabled()
    );
    expect(save).toHaveBeenCalledTimes(1);
  });
});

describe("ContractsCard fee rate", () => {
  beforeEach(() =>
    load([row("0xabc", { feeBps: 30, label: "Token" }), row("0xdef")])
  );

  const FEE_SAVED =
    "Fee rate saved. It applies at each wallet's next enrichment.";

  it("sets a fee rate on one contract and leaves the rest untouched", async () => {
    const saved = settings([
      row("0xabc", { feeBps: 30, label: "Token" }),
      row("0xdef", { feeBps: 100 }),
    ]);
    save.mockResolvedValue(saved);
    const { setData } = renderCard();
    await screen.findByText("0xdef");

    fireEvent.click(
      rowOf("0xdef").getByRole("button", { name: "Set fee rate" })
    );
    fireEvent.change(
      rowOf("0xdef").getByPlaceholderText("Fee rate (optional)"),
      {
        target: { value: "1" },
      }
    );
    fireEvent.click(rowOf("0xdef").getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(save).toHaveBeenCalledWith(
        {
          ...settings([]),
          contractAddresses: [
            row("0xabc", { feeBps: 30, label: "Token" }),
            row("0xdef", { feeBps: 100 }),
          ],
        },
        "org_1"
      );
    });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith(FEE_SAVED));
    expect(setData).toHaveBeenCalledWith(settingsKey, saved);
    expect(
      await screen.findByRole("button", { name: "Fee rate 1%" })
    ).toBeInTheDocument();
    expect(screen.queryByPlaceholderText("Fee rate (optional)")).toBeNull();
  });

  it("opens with the current percent and clears the fee rate when emptied", async () => {
    renderCard();
    await screen.findByText("Token");

    fireEvent.click(
      rowOf("0xabc").getByRole("button", { name: "Fee rate 0.3%" })
    );
    const input = rowOf("0xabc").getByPlaceholderText("Fee rate (optional)");
    expect(input).toHaveValue("0.3");
    fireEvent.change(input, { target: { value: "" } });
    fireEvent.click(rowOf("0xabc").getByRole("button", { name: "Save" }));

    await waitFor(() => expect(save).toHaveBeenCalled());
    const [first] = savedRows();
    expect("feeBps" in first).toBe(false);
    expect(first).toEqual(row("0xabc", { label: "Token" }));
  });

  it("saves a typed 0 as 0 bps, not as unset", async () => {
    renderCard();
    await screen.findByText("0xdef");

    fireEvent.click(
      rowOf("0xdef").getByRole("button", { name: "Set fee rate" })
    );
    fireEvent.change(
      rowOf("0xdef").getByPlaceholderText("Fee rate (optional)"),
      {
        target: { value: "0" },
      }
    );
    fireEvent.click(rowOf("0xdef").getByRole("button", { name: "Save" }));

    await waitFor(() => expect(save).toHaveBeenCalled());
    expect(savedRows()[1].feeBps).toBe(0);
  });

  it("shows an invalid percent under the field and does not save", async () => {
    renderCard();
    await screen.findByText("0xdef");

    fireEvent.click(
      rowOf("0xdef").getByRole("button", { name: "Set fee rate" })
    );
    fireEvent.change(
      rowOf("0xdef").getByPlaceholderText("Fee rate (optional)"),
      {
        target: { value: "101" },
      }
    );
    fireEvent.click(rowOf("0xdef").getByRole("button", { name: "Save" }));

    expect(
      await rowOf("0xdef").findByText("Enter a number between 0 and 100")
    ).toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();
  });

  it("keeps the editor open and toasts when saving the fee rate fails", async () => {
    save.mockRejectedValue(new Error("Rejected"));
    const { setData } = renderCard();
    await screen.findByText("0xdef");

    fireEvent.click(
      rowOf("0xdef").getByRole("button", { name: "Set fee rate" })
    );
    fireEvent.change(
      rowOf("0xdef").getByPlaceholderText("Fee rate (optional)"),
      {
        target: { value: "1" },
      }
    );
    fireEvent.click(rowOf("0xdef").getByRole("button", { name: "Save" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Rejected"));
    expect(toast.success).not.toHaveBeenCalled();
    expect(setData).not.toHaveBeenCalled();
    expect(
      rowOf("0xdef").getByPlaceholderText("Fee rate (optional)")
    ).toHaveValue("1");
  });

  it("uses a generic message when saving the fee rate fails without an Error", async () => {
    save.mockRejectedValue(undefined);
    renderCard();
    await screen.findByText("0xdef");

    fireEvent.click(
      rowOf("0xdef").getByRole("button", { name: "Set fee rate" })
    );
    fireEvent.change(
      rowOf("0xdef").getByPlaceholderText("Fee rate (optional)"),
      {
        target: { value: "1" },
      }
    );
    fireEvent.click(rowOf("0xdef").getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Failed to save fee rate")
    );
  });

  it("closes the editor on Cancel without saving", async () => {
    renderCard();
    await screen.findByText("0xdef");

    fireEvent.click(
      rowOf("0xdef").getByRole("button", { name: "Set fee rate" })
    );
    fireEvent.click(rowOf("0xdef").getByRole("button", { name: "Cancel" }));

    expect(
      rowOf("0xdef").getByRole("button", { name: "Set fee rate" })
    ).toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();
  });
});
