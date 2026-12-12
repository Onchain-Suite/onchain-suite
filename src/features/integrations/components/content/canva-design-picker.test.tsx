import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CanvaDesignPicker } from "./canva-design-picker";
import { canvaService } from "@/integrations/canva.service";
import { ConnectionsError } from "@/integrations/utils/connection-errors";

vi.mock("@/integrations/canva.service", () => ({
  canvaService: { designs: vi.fn(), export: vi.fn() },
}));
vi.mock("@/integrations/hooks/use-connections", () => ({
  useConnections: () => ({ organizationId: "org_1" }),
  useConnection: () => ({
    organizationId: "org_1",
    connection: null,
    canManage: false,
    isLoading: false,
  }),
}));
vi.mock("@/hooks/client/use-my-org-role", () => ({
  useMyOrgRole: () => ({ role: "MEMBER", loading: false }),
}));

const svc = vi.mocked(canvaService);
const never = <T,>() => new Promise<T>(() => {});
const page = {
  items: [
    { id: "d1", title: "Launch hero", thumbnailUrl: null, updatedAt: null },
  ],
  continuation: null,
};

function renderPicker(onInsert = vi.fn()) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <CanvaDesignPicker onInsert={onInsert} />
    </QueryClientProvider>
  );
  return onInsert;
}

describe("CanvaDesignPicker", () => {
  beforeEach(() => vi.resetAllMocks());

  it("waits for typing to stop, searches once, and drops the stale search", async () => {
    svc.designs.mockImplementation(() => never());
    renderPicker();
    await waitFor(() => expect(svc.designs).toHaveBeenCalledTimes(1));
    const [first] = svc.designs.mock.calls;

    const box = screen.getByLabelText("Search your Canva designs");
    fireEvent.change(box, { target: { value: "l" } });
    fireEvent.change(box, { target: { value: "lo" } });
    fireEvent.change(box, { target: { value: "logo" } });

    await waitFor(() => expect(svc.designs).toHaveBeenCalledTimes(2));
    expect(svc.designs.mock.calls[1]?.[0]).toMatchObject({ query: "logo" });
    // The keystrokes in between never reached the server.
    expect(svc.designs.mock.calls.map((c) => c[0].query ?? "")).toEqual([
      "",
      "logo",
    ]);
    // The search that was in flight was aborted when the query moved on.
    expect(first?.[1]?.aborted).toBe(true);
  });

  it("cancels an export in progress and inserts nothing", async () => {
    svc.designs.mockResolvedValue(page);
    svc.export.mockImplementation(() => never());
    const onInsert = renderPicker();

    fireEvent.click(await screen.findByRole("button", { name: /Launch hero/ }));
    fireEvent.click(
      screen.getByRole("button", { name: "Import “Launch hero”" })
    );

    expect(
      await screen.findByText("Exporting “Launch hero” from Canva…")
    ).toBeInTheDocument();
    const signal = svc.export.mock.calls[0]?.[2];
    expect(svc.export.mock.calls[0]?.slice(0, 2)).toEqual(["d1", 1]);

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(signal?.aborted).toBe(true);
    expect(await screen.findByLabelText("Canva designs")).toBeInTheDocument();
    expect(onInsert).not.toHaveBeenCalled();
  });

  it("inserts the exported image with the design's title as alt text", async () => {
    svc.designs.mockResolvedValue(page);
    svc.export.mockResolvedValue({
      url: "https://assets.example/hero.png",
      width: 1200,
      height: 600,
      name: null,
    });
    const onInsert = renderPicker();

    fireEvent.click(await screen.findByRole("button", { name: /Launch hero/ }));
    fireEvent.click(
      screen.getByRole("button", { name: "Import “Launch hero”" })
    );

    await waitFor(() =>
      expect(onInsert).toHaveBeenCalledWith({
        url: "https://assets.example/hero.png",
        width: 1200,
        height: 600,
        name: null,
        alt: "Launch hero",
      })
    );
  });

  it("is quietly not available on a server without the route", async () => {
    svc.designs.mockRejectedValue(
      new ConnectionsError("missing", "NOT_DEPLOYED", 404)
    );
    renderPicker();
    expect(await screen.findByText(/Not available yet/)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("asks a member to find an admin when Canva is not connected", async () => {
    svc.designs.mockRejectedValue(
      new ConnectionsError("Canva is not connected", "CANVA_NOT_CONNECTED", 409)
    );
    renderPicker();
    expect(
      await screen.findByText(
        "Ask a workspace owner or admin to connect Canva."
      )
    ).toBeInTheDocument();
  });
});
