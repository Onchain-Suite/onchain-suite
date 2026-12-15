import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { MigrateList } from "./migrate-list";
import { MIGRATIONS } from "@/integrations/data/migrations";
import type { Migration } from "@/integrations/types/sources";

vi.mock("@/integrations/hooks/use-connections", () => ({
  useConnections: () => ({
    connections: [{ connector: "mailchimp", verified: true, config: {} }],
    isLoading: false,
  }),
}));

// The dialog connects and runs a migration; the list only has to open it.
interface DialogStubProps {
  migration: Migration | null;
  oauthError?: string | null;
}

vi.mock("./migrate-dialog", () => ({
  MigrateDialog: ({ migration, oauthError }: DialogStubProps) =>
    migration ? (
      <div role="dialog">
        Migrate from {migration.name}
        {oauthError ? <p>{oauthError}</p> : null}
      </div>
    ) : null,
}));

const card = (name: string) =>
  screen.getByRole("button", { name: new RegExp(`^${name}`) });

describe("MigrateList", () => {
  it("lists every tool under its category, with a rail to narrow them", () => {
    render(<MigrateList />);

    const rail = within(
      screen.getByRole("navigation", { name: "Migration categories" })
    );
    expect(rail.getByRole("button", { name: /All/ })).toHaveTextContent(
      String(MIGRATIONS.length)
    );

    fireEvent.click(rail.getByRole("button", { name: /^CRM/ }));
    expect(screen.getByRole("heading", { name: "CRM" })).toBeInTheDocument();
    expect(card("HubSpot")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Mailchimp/ })).toBeNull();
  });

  it("says before anything starts whether data stays behind", () => {
    render(<MigrateList />);

    // Mailchimp has an importer and leaves campaign history behind.
    expect(card("Mailchimp")).toHaveTextContent("Some data stays behind");
    expect(within(card("Mailchimp")).getByText("Connected")).toBeTruthy();
    // No importer: it comes in as a file, so nothing is promised. Substack's
    // file is the ZIP its export gives, uploaded as is.
    expect(card("Substack")).toHaveTextContent(
      "Upload the ZIP Substack gives you"
    );
    expect(card("Substack")).not.toHaveTextContent("Comes in as a CSV export");
    expect(card("Substack")).not.toHaveTextContent("Everything comes across");
    // Klaviyo, Customer.io, Braze and Paragraph have importers on the server.
    for (const name of ["Klaviyo", "Customer.io", "Braze", "Paragraph"]) {
      expect(card(name)).not.toHaveTextContent("Comes in as a CSV export");
    }
  });

  it("searches across categories and hides the rail while it does", () => {
    render(<MigrateList />);

    fireEvent.change(screen.getByLabelText("Search tools to migrate from"), {
      target: { value: "hubspot" },
    });
    expect(screen.getByRole("heading", { name: "1 tool" })).toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: "Migration categories" })
    ).toBeNull();
  });

  it("offers the CSV route when nothing matches", () => {
    render(<MigrateList />);

    fireEvent.change(screen.getByLabelText("Search tools to migrate from"), {
      target: { value: "zzzmail" },
    });
    expect(
      screen.getByRole("heading", { name: /No migration built for/ })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Ask for zzzmail" })
    ).toBeTruthy();
    expect(card("CSV file")).toBeInTheDocument();
  });

  it("opens the tool's dialog from its card", async () => {
    render(<MigrateList />);

    fireEvent.click(card("Mailchimp"));
    expect(await screen.findByRole("dialog")).toHaveTextContent(
      "Migrate from Mailchimp"
    );
  });

  it("reopens the tool after OAuth, with the failure inline", async () => {
    render(
      <MigrateList
        reopen={{
          kind: "error",
          connector: "hubspot",
          message: "You cancelled on HubSpot. Nothing was connected.",
        }}
      />
    );

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("Migrate from HubSpot");
    expect(dialog).toHaveTextContent("You cancelled on HubSpot.");
  });

  it("reopens the tool after a successful OAuth without an error", async () => {
    render(
      <MigrateList
        reopen={{
          kind: "success",
          connector: "salesforce",
          message: "Salesforce connected",
        }}
      />
    );

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("Migrate from Salesforce");
    expect(dialog).not.toHaveTextContent("Salesforce connected");
  });
});
