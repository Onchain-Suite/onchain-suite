import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ProjectCard } from "./project-card";
import {
  type ProjectSettingsFormData,
  projectSettingsQueries,
  projectSettingsService,
  type SupportedChain,
} from "@/settings/project-settings.service";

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

const getSettings = vi.spyOn(projectSettingsService, "getProjectSettings");
const getChains = vi.spyOn(projectSettingsService, "getSupportedChains");
const save = vi.spyOn(projectSettingsService, "saveProjectSettings");

const settings = (
  over: Partial<ProjectSettingsFormData> = {}
): ProjectSettingsFormData => ({
  name: "Acme Protocol",
  email: "billing@acme.xyz",
  phone: "555-0100",
  taxId: "TX-1",
  address: "1 Main St",
  timezone: "Europe/London",
  tokenTicker: "ACME",
  primaryChains: ["eth-mainnet", "base-mainnet"],
  contractAddresses: [
    { chain: "eth-mainnet", address: "0xabc", label: "Token", feeBps: 30 },
  ],
  treasuryWallets: [],
  teamWallets: [],
  revealContactEmails: false,
  ...over,
});

const chain = (
  slug: string,
  label: string,
  testnet = false
): SupportedChain => ({
  slug,
  label,
  family: "evm",
  testnet,
});
const CHAINS = [
  chain("eth-mainnet", "Ethereum"),
  chain("base-mainnet", "Base"),
  chain("eth-sepolia", "Sepolia", true),
];

const settingsKey = projectSettingsQueries.detail("org_1").queryKey;

function renderCard() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const setData = vi.spyOn(client, "setQueryData");
  render(
    <QueryClientProvider client={client}>
      <ProjectCard />
    </QueryClientProvider>
  );
  return { client, setData };
}

const definition = (label: string) => {
  const dd = screen.getByText(label).closest("div")?.querySelector("dd");
  if (!dd) throw new Error(`no value for ${label}`);
  return dd;
};

const edit = async () => {
  const button = await screen.findByRole("button", { name: "Edit" });
  await waitFor(() => expect(button).toBeEnabled());
  fireEvent.click(button);
};

const field = (label: string) =>
  screen.getByLabelText(label) as HTMLInputElement;

const saveChanges = () =>
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

beforeEach(() => {
  vi.clearAllMocks();
  org.id = "org_1";
  getSettings.mockResolvedValue(settings());
  getChains.mockResolvedValue(CHAINS);
  save.mockImplementation(async (values) => values);
});

describe("ProjectCard read view", () => {
  it("shows no values and a disabled Edit while loading", () => {
    getSettings.mockReturnValue(new Promise(() => undefined));
    renderCard();

    expect(screen.getByText("Project")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit" })).toBeDisabled();
    expect(screen.queryByText("Billing email")).toBeNull();
  });

  it("shows the saved project with chain slugs as their labels", async () => {
    renderCard();

    expect(await screen.findByText("Acme Protocol")).toBeInTheDocument();
    expect(definition("Token ticker")).toHaveTextContent("ACME");
    expect(definition("Billing email")).toHaveTextContent("billing@acme.xyz");
    expect(definition("Billing address")).toHaveTextContent("1 Main St");
    await waitFor(() =>
      expect(definition("Primary chains")).toHaveTextContent("Ethereum, Base")
    );
    expect(screen.getByRole("button", { name: "Edit" })).toBeEnabled();
  });

  it("falls back to the raw slug for a chain it has no label for", async () => {
    getSettings.mockResolvedValue(
      settings({ primaryChains: ["zora-mainnet"] })
    );
    renderCard();

    await screen.findByText("Acme Protocol");
    await waitFor(() => expect(getChains).toHaveBeenCalled());
    expect(definition("Primary chains")).toHaveTextContent("zora-mainnet");
  });

  it("shows a dash, not a count, for no primary chains", async () => {
    getSettings.mockResolvedValue(settings({ primaryChains: [] }));
    renderCard();

    await screen.findByText("Acme Protocol");
    expect(definition("Primary chains")).toHaveTextContent("-");
  });

  // Changed on purpose (was: "renders a missing text field blank, not as a
  // dash"): blank text reads as unknown, so "-" with "No data" for readers.
  it("renders a blank text field as a dash with No data, not blank", async () => {
    getSettings.mockResolvedValue(
      settings({ name: "", tokenTicker: "", email: "", address: "  " })
    );
    renderCard();

    await screen.findByText("Project / protocol name");
    expect(definition("Project / protocol name")).toHaveTextContent("-");
    expect(definition("Project / protocol name")).toHaveTextContent("No data");
    expect(definition("Token ticker")).toHaveTextContent("-");
    expect(definition("Billing address")).toHaveTextContent("-");
  });

  // Changed on purpose (was: "shows a dash for every field when the settings
  // cannot be loaded" with Edit enabled): a failed read shows the load error
  // with Retry and Edit is disabled. No toast is raised (kept).
  it("shows the load error with Retry and a disabled Edit when the settings cannot be loaded", async () => {
    getSettings.mockRejectedValueOnce(new Error("down"));
    renderCard();

    expect(
      await screen.findByText("Couldn't load the project settings.")
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit" })).toBeDisabled();
    expect(screen.queryByText("Billing email")).toBeNull();
    expect(toast.error).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByText("Acme Protocol")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit" })).toBeEnabled();
  });

  it("without an organization shows dashes, disables Edit and never fetches", async () => {
    org.id = null;
    renderCard();

    expect(await screen.findByText("Billing email")).toBeInTheDocument();
    expect(definition("Billing email")).toHaveTextContent("-");
    expect(screen.getByRole("button", { name: "Edit" })).toBeDisabled();
    expect(getSettings).not.toHaveBeenCalled();
    expect(getChains).not.toHaveBeenCalled();
  });
});

describe("ProjectCard editing", () => {
  it("opens the form filled with the saved values", async () => {
    renderCard();
    await edit();

    expect(field("Project / protocol name").value).toBe("Acme Protocol");
    expect(field("Token ticker").value).toBe("ACME");
    expect(field("Billing email").value).toBe("billing@acme.xyz");
    expect(field("Billing address").value).toBe("1 Main St");
    expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "2 chains selected" })
      ).toBeInTheDocument()
    );
  });

  it("discards edits on Cancel without calling the service", async () => {
    renderCard();
    await edit();

    fireEvent.change(field("Project / protocol name"), {
      target: { value: "Changed" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(save).not.toHaveBeenCalled();
    expect(screen.getByText("Acme Protocol")).toBeInTheDocument();
    expect(screen.queryByText("Changed")).toBeNull();
    await edit();
    expect(field("Project / protocol name").value).toBe("Acme Protocol");
  });

  it("saves trimmed fields on top of the loaded settings, writes the cache and returns to the read view", async () => {
    const saved = settings({ name: "New Name", tokenTicker: "NEW" });
    save.mockResolvedValue(saved);
    const { setData } = renderCard();
    await edit();

    fireEvent.change(field("Project / protocol name"), {
      target: { value: "  New Name " },
    });
    fireEvent.change(field("Token ticker"), { target: { value: " NEW " } });
    fireEvent.change(field("Billing email"), {
      target: { value: " billing@acme.xyz " },
    });
    fireEvent.change(field("Billing address"), {
      target: { value: "  2 Side St " },
    });
    saveChanges();

    await waitFor(() => {
      expect(save).toHaveBeenCalledWith(
        {
          ...settings(),
          name: "New Name",
          tokenTicker: "NEW",
          email: "billing@acme.xyz",
          address: "2 Side St",
          primaryChains: ["eth-mainnet", "base-mainnet"],
        },
        "org_1"
      );
    });
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Project settings saved")
    );
    expect(setData).toHaveBeenCalledWith(settingsKey, saved);
    expect(await screen.findByText("New Name")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit" })).toBeEnabled();
    expect(screen.queryByLabelText("Project / protocol name")).toBeNull();
  });

  it("shows Saving and disables Save while the save is in flight", async () => {
    let finish: (value: ProjectSettingsFormData) => void = () => undefined;
    save.mockReturnValue(
      new Promise<ProjectSettingsFormData>((resolve) => {
        finish = resolve;
      })
    );
    renderCard();
    await edit();

    saveChanges();

    expect(
      await screen.findByRole("button", { name: "Saving…" })
    ).toBeDisabled();
    finish(settings());
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Project settings saved")
    );
  });

  it("stays in the form with the edit intact and writes nothing when the save fails", async () => {
    save.mockRejectedValue(new Error("Unsupported chains: foo"));
    const { setData } = renderCard();
    await edit();

    fireEvent.change(field("Project / protocol name"), {
      target: { value: "Changed" },
    });
    saveChanges();

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Unsupported chains: foo")
    );
    expect(toast.success).not.toHaveBeenCalled();
    expect(setData).not.toHaveBeenCalled();
    expect(field("Project / protocol name").value).toBe("Changed");
    expect(screen.getByRole("button", { name: "Save changes" })).toBeEnabled();
  });

  it("uses a generic message when the save fails without an Error", async () => {
    save.mockRejectedValue("nope");
    renderCard();
    await edit();

    saveChanges();

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Failed to save settings")
    );
  });

  // Changed on purpose (was: "cannot save when the settings never loaded",
  // which opened the form after a failed read and saved): Edit is disabled for
  // a failed read, so that path is unreachable. The writer's own guard is
  // still covered in use-project-editor.test.tsx.
  it("cannot start editing when the settings never loaded", async () => {
    getSettings.mockRejectedValue(new Error("down"));
    const { setData } = renderCard();

    await screen.findByText("Couldn't load the project settings.");
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));

    expect(screen.queryByRole("button", { name: "Save changes" })).toBeNull();
    expect(save).not.toHaveBeenCalled();
    expect(setData).not.toHaveBeenCalled();
  });

  it("keeps what the user typed when the settings are refetched mid-edit", async () => {
    const { client } = renderCard();
    await edit();
    fireEvent.change(field("Project / protocol name"), {
      target: { value: "Typed Name" },
    });

    getSettings.mockResolvedValue(settings({ tokenTicker: "NEWTKR" }));
    await client.invalidateQueries({ queryKey: settingsKey });

    await waitFor(() => expect(field("Token ticker").value).toBe("NEWTKR"));
    expect(field("Project / protocol name").value).toBe("Typed Name");
  });
});

describe("ProjectCard primary chains", () => {
  const openChains = async (name: string | RegExp) => {
    fireEvent.click(await screen.findByRole("button", { name }));
  };

  it("lists mainnet and testnet chains in their own groups", async () => {
    getSettings.mockResolvedValue(settings({ primaryChains: [] }));
    renderCard();
    await edit();

    await openChains("Select chains");

    expect(await screen.findByText("Mainnet")).toBeInTheDocument();
    expect(screen.getByText("Testnet")).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "Ethereum" })
    ).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Base" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Sepolia" })).toBeInTheDocument();
  });

  it("shows one chain by name and several as a count, and saves them in pick order", async () => {
    getSettings.mockResolvedValue(settings({ primaryChains: [] }));
    renderCard();
    await edit();
    await openChains("Select chains");

    fireEvent.click(await screen.findByRole("option", { name: "Base" }));
    expect(screen.getByRole("button", { name: "Base" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Remove Base" })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("option", { name: "Sepolia" }));
    expect(
      screen.getByRole("button", { name: "2 chains selected" })
    ).toBeInTheDocument();

    saveChanges();
    await waitFor(() => expect(save).toHaveBeenCalled());
    expect(save.mock.calls[0][0].primaryChains).toEqual([
      "base-mainnet",
      "eth-sepolia",
    ]);
  });

  it("unselects a chain from the list or from its chip", async () => {
    renderCard();
    await edit();

    fireEvent.click(await screen.findByRole("button", { name: "Remove Base" }));
    expect(screen.queryByRole("button", { name: "Remove Base" })).toBeNull();
    expect(
      screen.getByRole("button", { name: "Ethereum" })
    ).toBeInTheDocument();

    await openChains("Ethereum");
    fireEvent.click(await screen.findByRole("option", { name: "Ethereum" }));
    expect(
      screen.getByRole("button", { name: "Select chains" })
    ).toBeInTheDocument();

    saveChanges();
    await waitFor(() => expect(save).toHaveBeenCalled());
    expect(save.mock.calls[0][0].primaryChains).toEqual([]);
  });

  it("filters the chain list and says when nothing matches", async () => {
    renderCard();
    await edit();
    await openChains("2 chains selected");

    fireEvent.change(await screen.findByPlaceholderText("Search chains…"), {
      target: { value: "zzz" },
    });

    expect(await screen.findByText("No chains found.")).toBeInTheDocument();
  });

  it("puts the original chains back on Cancel", async () => {
    renderCard();
    await edit();

    fireEvent.click(await screen.findByRole("button", { name: "Remove Base" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await edit();

    expect(
      await screen.findByRole("button", { name: "2 chains selected" })
    ).toBeInTheDocument();
  });

  it("offers no chain list when the supported chains cannot be loaded", async () => {
    getChains.mockRejectedValue(new Error("down"));
    getSettings.mockResolvedValue(settings({ primaryChains: ["eth-mainnet"] }));
    renderCard();
    await edit();

    // The saved slug still shows, labelled by its slug.
    expect(
      await screen.findByRole("button", { name: "eth-mainnet" })
    ).toBeInTheDocument();
    await openChains("eth-mainnet");
    expect(await screen.findByText("No chains found.")).toBeInTheDocument();
    expect(screen.queryByText("Mainnet")).toBeNull();
  });
});
