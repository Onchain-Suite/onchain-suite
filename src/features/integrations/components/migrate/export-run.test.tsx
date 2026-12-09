import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ExportRun } from "./export-run";
import { connectorRunsService } from "@/integrations/connector-runs.service";
import type { ConnectorDef } from "@/integrations/types/connectors";

vi.mock("@/integrations/connector-runs.service", () => ({
  connectorRunsService: { startExport: vi.fn(), exportStatus: vi.fn() },
}));

const startExport = vi.mocked(connectorRunsService.startExport);
const exportStatus = vi.mocked(connectorRunsService.exportStatus);

const def: ConnectorDef = {
  id: "braze",
  label: "Braze",
  connect: "paste",
  fields: [],
  action: "migrate",
};

function renderRun() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ExportRun def={def} consent={<p>Consent</p>} agreed />
    </QueryClientProvider>
  );
}

describe("ExportRun", () => {
  beforeEach(() => {
    startExport.mockReset();
    exportStatus.mockReset();
  });

  it("checks the same job again after you stop watching, instead of starting a new export", async () => {
    startExport.mockResolvedValue({
      jobId: "job_1",
      state: "queued",
      listName: "Braze import",
    } as never);
    exportStatus.mockResolvedValue({ jobId: "job_1", state: "active" });
    renderRun();

    fireEvent.click(screen.getByRole("button", { name: /Start migration/ }));
    await waitFor(() => expect(exportStatus).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole("button", { name: "Stop watching" }));
    await screen.findByRole("button", { name: /Check again/ });

    exportStatus.mockResolvedValue({
      jobId: "job_1",
      state: "completed",
      result: {
        scanned: 2,
        created: 2,
        alreadyMigrated: 0,
        held: 0,
        skipped: 0,
        listName: "Braze import",
      },
    } as never);
    fireEvent.click(screen.getByRole("button", { name: /Check again/ }));

    await waitFor(() => expect(exportStatus).toHaveBeenCalledTimes(2));
    expect(exportStatus).toHaveBeenLastCalledWith(
      "braze",
      "job_1",
      expect.anything()
    );
    expect(startExport).toHaveBeenCalledTimes(1);
  });
});
