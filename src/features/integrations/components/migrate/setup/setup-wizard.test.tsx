import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SetupWizard } from "./setup-wizard";
import type { MigrateDiscovery } from "@/integrations/contracts";
import { migrateSetupService } from "@/integrations/migrate-setup.service";
import type { ConnectorDef } from "@/integrations/types/connectors";

vi.mock("@/integrations/migrate-setup.service", () => ({
  migrateSetupService: {
    discover: vi.fn(),
    settings: vi.fn(),
    saveSettings: vi.fn(),
    preview: vi.fn(),
  },
}));
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({ organizationId: "org_1" }),
}));
const role = vi.hoisted(() => ({ current: "ADMIN" as string | null }));
vi.mock("@/hooks/client/use-my-org-role", () => ({
  useMyOrgRole: () => ({ role: role.current, loading: false }),
}));

const save = vi.mocked(migrateSetupService.saveSettings);
const preview = vi.mocked(migrateSetupService.preview);

const def: ConnectorDef = {
  id: "mailchimp",
  label: "Mailchimp",
  connect: "oauth",
  fields: [],
  action: "migrate",
};

const discovery: MigrateDiscovery = {
  account: { label: "Acme Co" },
  collections: [
    { id: "aud1", name: "Newsletter", kind: "audience", count: 1200 },
    { id: "tag1", name: "VIP", kind: "tag", count: 12 },
  ],
  fields: [
    {
      key: "EMAIL",
      label: "Email address",
      type: "email",
      suggestedTarget: "email",
      sample: "ada@example.com",
    },
    {
      key: "FNAME",
      label: "First name",
      type: "string",
      suggestedTarget: "name",
      sample: "Ada",
    },
  ],
  supports: { unsubscribed: true, activeSince: true, schedule: true },
};

function renderWizard(onDone = vi.fn(), onClose = vi.fn()) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <SetupWizard
        def={def}
        discovery={discovery}
        saved={null}
        onDone={onDone}
        onClose={onClose}
        closeLabel="Skip setup"
      />
    </QueryClientProvider>
  );
  return { onDone, onClose };
}

const currentStep = () =>
  screen
    .getByRole("list", { name: "Import setup steps" })
    .querySelector('[aria-current="step"]')?.textContent;

const next = () =>
  fireEvent.click(screen.getByRole("button", { name: "Next" }));

describe("SetupWizard", () => {
  beforeEach(() => {
    save.mockReset();
    preview.mockReset();
    role.current = "ADMIN";
    preview.mockResolvedValue({
      rows: [
        {
          email: "ada@example.com",
          wallet: null,
          name: "Ada",
          collections: ["Newsletter"],
          fields: {},
        },
      ],
      total: 1212,
    });
  });

  it("walks the four steps forward and back", () => {
    renderWizard();
    expect(currentStep()).toContain("Choose");
    expect(screen.getByText("Acme Co")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();

    next();
    expect(currentStep()).toContain("Map fields");
    expect(screen.getByText("e.g. ada@example.com")).toBeInTheDocument();
    expect(
      screen.getByText("2 of 2 fields mapped. Unmapped fields are skipped.")
    ).toBeInTheDocument();

    next();
    expect(currentStep()).toContain("Rules");
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(currentStep()).toContain("Map fields");
  });

  it("will not leave Choose with nothing picked", () => {
    renderWizard();
    fireEvent.click(
      screen.getByRole("switch", { name: "Everything in Mailchimp" })
    );
    expect(screen.getByText("Audiences")).toBeInTheDocument();
    expect(screen.getByText("1,200")).toBeInTheDocument();

    next();
    expect(screen.getByRole("alert")).toHaveTextContent(/at least one/);
    expect(currentStep()).toContain("Choose");

    fireEvent.click(screen.getByRole("checkbox", { name: "VIP" }));
    next();
    expect(currentStep()).toContain("Map fields");
  });

  it("saves the whole draft in one PUT, then hands back", async () => {
    save.mockImplementation(async (_c, s) => s);
    const { onDone } = renderWizard();

    fireEvent.click(
      screen.getByRole("switch", { name: "Everything in Mailchimp" })
    );
    fireEvent.click(screen.getByRole("checkbox", { name: "Newsletter" }));
    fireEvent.click(
      screen.getByRole("switch", { name: "Include unsubscribed contacts" })
    );
    next();
    next();

    fireEvent.click(screen.getByRole("radio", { name: /^Update/ }));
    const tag = screen.getByLabelText(/Tag every imported contact/);
    fireEvent.change(tag, { target: { value: "  mc-import  " } });
    fireEvent.click(
      screen.getByRole("radio", { name: /^Ask them to confirm/ })
    );
    next();

    expect(currentStep()).toContain("Schedule");
    expect(
      await screen.findByText("1,212 contacts. The first 1:")
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "Every day" }));
    expect(save).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Save and continue" }));
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(save).toHaveBeenCalledTimes(1);
    expect(save.mock.calls[0]?.[0]).toBe("mailchimp");
    expect(save.mock.calls[0]?.[1]).toEqual({
      selection: { mode: "some", collectionIds: ["aud1"] },
      includeUnsubscribed: true,
      activeSinceDays: null,
      fieldMap: [
        { source: "EMAIL", target: "email", createField: false },
        { source: "FNAME", target: "name", createField: false },
      ],
      duplicates: "update",
      sourceTag: "mc-import",
      consent: "double_opt_in",
      schedule: "daily",
    });
  });

  it("shows a failed save inline and stays put", async () => {
    save.mockRejectedValue(new Error("Settings rejected"));
    const { onDone } = renderWizard();
    next();
    next();
    next();
    fireEvent.click(screen.getByRole("button", { name: "Save and continue" }));
    expect(await screen.findByText("Settings rejected")).toBeInTheDocument();
    expect(onDone).not.toHaveBeenCalled();
  });

  it("lets only an owner or admin save", () => {
    role.current = "MEMBER";
    renderWizard();
    next();
    next();
    next();
    expect(
      screen.getByRole("button", { name: "Save and continue" })
    ).toBeDisabled();
    expect(
      screen.getByText(
        "Only a workspace owner or admin can save import settings."
      )
    ).toBeInTheDocument();
  });

  it("can be skipped", () => {
    const { onClose } = renderWizard();
    fireEvent.click(screen.getByRole("button", { name: "Skip setup" }));
    expect(onClose).toHaveBeenCalled();
  });
});
