import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AuditLog } from "./audit-log";

const { service } = vi.hoisted(() => ({ service: { list: vi.fn() } }));
vi.mock("@/settings/audit.service", () => ({ auditService: service }));

const entry = (id: string, over: Record<string, unknown> = {}) => ({
  id,
  at: "2026-12-01T00:00:00Z",
  actorLabel: "Ada Lovelace",
  area: "access",
  action: "invited a teammate",
  target: { kind: "user", label: "bob@acme.test" },
  ...over,
});

const renderLog = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AuditLog />
    </QueryClientProvider>
  );

beforeEach(() => {
  service.list.mockReset();
});

describe("AuditLog", () => {
  it("shows placeholder rows while loading", () => {
    service.list.mockReturnValue(new Promise(() => undefined));
    const { container } = renderLog();
    expect(screen.getByText("Audit log")).toBeInTheDocument();
    expect(container.querySelectorAll('[data-slot="skeleton"]').length).toBe(4);
  });

  it("lists who did what, to whom and in which area", async () => {
    service.list.mockResolvedValue({
      items: [entry("e1")],
      nextCursor: null,
      areas: ["access", "mystery"],
    });
    renderLog();
    expect(await screen.findByText("Ada Lovelace")).toBeInTheDocument();
    expect(screen.getByText("invited a teammate")).toBeInTheDocument();
    expect(screen.getByText("bob@acme.test")).toBeInTheDocument();
    expect(screen.getByText("AL")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "All" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "mystery" })).toBeInTheDocument();
    expect(screen.queryByText("Load more")).toBeNull();
  });

  it("renders an entry without a target", async () => {
    service.list.mockResolvedValue({
      items: [entry("e1", { target: null })],
      nextCursor: null,
      areas: [],
    });
    renderLog();
    expect(await screen.findByText("invited a teammate")).toBeInTheDocument();
    expect(screen.queryByText("bob@acme.test")).toBeNull();
  });

  it("explains an empty log", async () => {
    service.list.mockResolvedValue({ items: [], nextCursor: null, areas: [] });
    renderLog();
    expect(
      await screen.findByText("No activity recorded yet")
    ).toBeInTheDocument();
  });

  it("offers a retry when the read fails", async () => {
    service.list.mockRejectedValueOnce(new Error("nope"));
    renderLog();
    const retry = await screen.findByRole("button", { name: "Retry" });
    service.list.mockResolvedValue({
      items: [entry("e1")],
      nextCursor: null,
      areas: [],
    });
    fireEvent.click(retry);
    expect(await screen.findByText("Ada Lovelace")).toBeInTheDocument();
  });

  it("filters by area and loads more", async () => {
    service.list.mockResolvedValue({
      items: [entry("e1")],
      nextCursor: "c2",
      areas: ["access", "billing"],
    });
    renderLog();
    fireEvent.click(await screen.findByRole("button", { name: "Load more" }));
    await waitFor(() =>
      expect(service.list).toHaveBeenLastCalledWith({
        area: undefined,
        cursor: "c2",
      })
    );
    fireEvent.click(screen.getByRole("button", { name: "Billing" }));
    await waitFor(() =>
      expect(service.list).toHaveBeenLastCalledWith({
        area: "billing",
        cursor: undefined,
      })
    );
  });
});
