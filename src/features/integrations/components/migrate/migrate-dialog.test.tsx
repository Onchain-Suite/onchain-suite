import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { MigrateDialog } from "./migrate-dialog";
import { MIGRATIONS } from "@/integrations/data/migrations";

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
