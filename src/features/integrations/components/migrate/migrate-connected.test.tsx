import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MigrateConnected } from "./migrate-connected";
import { connectorRunsService } from "@/integrations/connector-runs.service";
import type { MigrateDiscovery } from "@/integrations/contracts";
import { connectorFor } from "@/integrations/data/connectors";
import { migrateSetupService } from "@/integrations/migrate-setup.service";
import type { ConnectorDef } from "@/integrations/types/connectors";
import { toRunStatus } from "@/integrations/utils/runs";

vi.mock("@/integrations/migrate-setup.service", () => ({
  migrateSetupService: {
    discover: vi.fn(),
    settings: vi.fn(),
    saveSettings: vi.fn(),
    preview: vi.fn(),
  },
}));
vi.mock("@/integrations/connector-runs.service", () => ({
  connectorRunsService: { status: vi.fn(), start: vi.fn(), stop: vi.fn() },
}));
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({ organizationId: "org_1" }),
}));
vi.mock("@/hooks/client/use-my-org-role", () => ({
  useMyOrgRole: () => ({ role: "OWNER", loading: false }),
}));
// The run itself has its own tests; here only which view shows matters.
vi.mock("./migration-run", () => ({
  MigrationRun: ({ def }: { def: ConnectorDef }) => (
    <div>one-click migration for {def.label}</div>
  ),
}));

const discover = vi.mocked(migrateSetupService.discover);
const settings = vi.mocked(migrateSetupService.settings);
const runStatus = vi.mocked(connectorRunsService.status);

const discovery: MigrateDiscovery = {
  account: { label: "Acme Co" },
  collections: [],
  fields: [
    {
      key: "email",
      label: "Email",
      type: "email",
      suggestedTarget: "email",
      sample: null,
    },
  ],
  supports: { unsubscribed: false, activeSince: false, schedule: false },
};

function renderFor(id: string, openSetup = false) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MigrateConnected
        def={connectorFor(id) as ConnectorDef}
        openSetup={openSetup}
      />
    </QueryClientProvider>
  );
}

describe("MigrateConnected", () => {
  beforeEach(() => {
    discover.mockReset();
    settings.mockReset();
    runStatus.mockReset();
    runStatus.mockResolvedValue(toRunStatus({}, "mailchimp"));
  });

  it("falls back to the one-click migration when discover is a 404", async () => {
    discover.mockResolvedValue(null);
    settings.mockResolvedValue(null);
    renderFor("mailchimp");

    expect(
      await screen.findByText("one-click migration for Mailchimp")
    ).toBeInTheDocument();
    expect(screen.queryByText("Set up the import")).toBeNull();
  });

  it("falls back when only the settings route is missing", async () => {
    discover.mockResolvedValue(discovery);
    settings.mockResolvedValue(null);
    renderFor("kit");

    expect(
      await screen.findByText("one-click migration for Kit")
    ).toBeInTheDocument();
  });

  it("opens the wizard first, then the run with Edit import settings", async () => {
    discover.mockResolvedValue(discovery);
    settings.mockResolvedValue(null);
    // The server's defaults, never saved: the wizard opens even though a
    // run exists.
    settings.mockResolvedValueOnce({
      selection: { mode: "all", collectionIds: [] },
      includeUnsubscribed: false,
      activeSinceDays: null,
      fieldMap: [{ source: "email", target: "email", createField: false }],
      duplicates: "fill_empty",
      sourceTag: "from-mailchimp",
      consent: "keep",
      schedule: "once",
      saved: false,
      updatedAt: null,
    });
    runStatus.mockResolvedValue({
      ...toRunStatus({}, "mailchimp"),
      state: "completed",
    });
    renderFor("mailchimp");

    expect(await screen.findByText("Set up the import")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Skip setup" }));

    expect(
      screen.getByText("one-click migration for Mailchimp")
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Not saved yet: the defaults apply: everything, 1 field mapped, fills in blanks, runs once."
      )
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Edit import settings" })
    );
    expect(screen.getByText("Set up the import")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
  });

  it("goes straight to the run once settings are saved", async () => {
    discover.mockResolvedValue(discovery);
    settings.mockResolvedValue({
      selection: { mode: "all", collectionIds: [] },
      includeUnsubscribed: false,
      activeSinceDays: null,
      fieldMap: [{ source: "email", target: "email", createField: false }],
      duplicates: "update",
      sourceTag: null,
      consent: "keep",
      schedule: "once",
      saved: true,
      updatedAt: new Date(Date.now() - 3 * 60_000).toISOString(),
    });
    renderFor("mailchimp");

    expect(
      await screen.findByRole("button", { name: "Edit import settings" })
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Settings saved 3 minutes ago: everything, 1 field mapped, updates existing contacts, runs once."
      )
    ).toBeInTheDocument();
    expect(screen.queryByText("Set up the import")).toBeNull();
    // The saved flag decides: no run read is needed.
    expect(runStatus).not.toHaveBeenCalled();
  });

  it("opens the wizard from a deep link even when settings are saved", async () => {
    discover.mockResolvedValue(discovery);
    settings.mockResolvedValue({
      selection: { mode: "all", collectionIds: [] },
      includeUnsubscribed: false,
      activeSinceDays: null,
      fieldMap: [{ source: "email", target: "email", createField: false }],
      duplicates: "update",
      sourceTag: null,
      consent: "keep",
      schedule: "once",
      saved: true,
      updatedAt: null,
    });
    renderFor("mailchimp", true);

    expect(await screen.findByText("Set up the import")).toBeInTheDocument();
    // Saved settings: leaving the wizard goes to the migration, as editing.
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(
      screen.getByRole("button", { name: "Edit import settings" })
    ).toBeInTheDocument();
  });

  it("falls back to an existing run when the server does not say", async () => {
    discover.mockResolvedValue(discovery);
    settings.mockResolvedValue(null);
    settings.mockResolvedValueOnce({
      selection: { mode: "all", collectionIds: [] },
      includeUnsubscribed: false,
      activeSinceDays: null,
      fieldMap: [],
      duplicates: "update",
      sourceTag: null,
      consent: "keep",
      schedule: "once",
      saved: null,
      updatedAt: null,
    });
    runStatus.mockResolvedValue({
      ...toRunStatus({}, "mailchimp"),
      state: "completed",
    });
    renderFor("mailchimp");

    expect(
      await screen.findByRole("button", { name: "Edit import settings" })
    ).toBeInTheDocument();
    expect(screen.queryByText("Set up the import")).toBeNull();
  });

  it("shows a failed read inline with Retry, and keeps the migration", async () => {
    discover.mockRejectedValueOnce(new Error("Mailchimp timed out"));
    discover.mockResolvedValue(discovery);
    settings.mockResolvedValue({
      selection: { mode: "all", collectionIds: [] },
      includeUnsubscribed: false,
      activeSinceDays: null,
      fieldMap: [],
      duplicates: "update",
      sourceTag: null,
      consent: "keep",
      schedule: "once",
      saved: false,
      updatedAt: null,
    });
    renderFor("mailchimp");

    expect(await screen.findByText("Mailchimp timed out")).toBeInTheDocument();
    expect(
      screen.getByText("one-click migration for Mailchimp")
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Set up the import")).toBeInTheDocument();
  });
});
