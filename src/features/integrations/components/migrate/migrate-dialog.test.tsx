import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { MigrateDialog } from "./migrate-dialog";
import { MIGRATIONS } from "@/integrations/data/migrations";

// Connecting needs the connections read; these tests only cover the copy.
vi.mock("../connect/connector-panel", () => ({
  ConnectorPanel: () => <div>connect panel</div>,
}));

const migration = (id: string) => MIGRATIONS.find((m) => m.id === id) ?? null;

describe("MigrateDialog without an importer", () => {
  it("tells a Substack user to upload the export ZIP as it is", () => {
    render(
      <MigrateDialog
        migration={migration("substack")}
        onOpenChange={() => {}}
      />
    );

    expect(screen.getByText(/Settings, then Exports/)).toBeInTheDocument();
    expect(
      screen.getByText(/Upload the ZIP Substack gives you as it is/)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Upload the Substack ZIP" })
    ).toHaveAttribute("href", "/audience/import-export");
  });
});

describe("MigrateDialog after an OAuth sign-in", () => {
  it("shows why the connection failed above the connect panel", () => {
    render(
      <MigrateDialog
        migration={migration("hubspot")}
        oauthError="The sign-in link expired. Start again."
        onOpenChange={() => {}}
      />
    );

    expect(screen.getByText("HubSpot wasn't connected")).toBeInTheDocument();
    expect(
      screen.getByText("The sign-in link expired. Start again.")
    ).toBeInTheDocument();
    expect(screen.getByText("connect panel")).toBeInTheDocument();
  });

  it("shows no error without one", () => {
    render(
      <MigrateDialog migration={migration("hubspot")} onOpenChange={() => {}} />
    );
    expect(screen.queryByText("HubSpot wasn't connected")).toBeNull();
  });
});
