import type * as ReactQuery from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiTab } from "./api-tab";
import type { DeveloperKey } from "@/integrations/contracts";
import { DeveloperApiError } from "@/integrations/developer.service";

const state = vi.hoisted(() => ({ keys: {} as Record<string, unknown> }));

vi.mock("@tanstack/react-query", async (importOriginal) => ({
  ...(await importOriginal<typeof ReactQuery>()),
  useQuery: () => state.keys,
}));
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({ organizationId: "org_1" }),
}));
// The key dialogs bring mutations with them; the tab's own behaviour is
// what is under test here.
vi.mock("./create-key-dialog", () => ({ CreateKeyDialog: () => null }));
vi.mock("./roll-key-dialog", () => ({ RollKeyDialog: () => null }));
vi.mock("./revoke-key-dialog", () => ({ RevokeKeyDialog: () => null }));

const NOW = Date.parse("2026-12-09T12:00:00Z");

const key = (over: Partial<DeveloperKey>): DeveloperKey => ({
  id: "k1",
  name: "Prod server",
  prefix: "sk_live_ab12",
  environment: "live",
  scope: "read_write",
  status: "active",
  lastUsedAt: "2026-12-09T11:58:00Z",
  revokedAt: null,
  createdAt: "2026-11-01T00:00:00Z",
  ...over,
});

const loaded = (data: DeveloperKey[]) => ({
  data,
  dataUpdatedAt: NOW,
  isPending: false,
  isError: false,
  error: null,
  refetch: vi.fn(),
});

describe("ApiTab", () => {
  beforeEach(() => {
    window.HTMLElement.prototype.scrollIntoView = vi.fn();
  });

  it("puts each live key on the board with how it is being used", () => {
    state.keys = loaded([
      key({}),
      key({
        id: "k2",
        name: "CI",
        environment: "test",
        scope: "send_only",
        lastUsedAt: null,
      }),
      key({ id: "k3", name: "Old", status: "revoked" }),
    ]);
    render(<ApiTab />);

    const board = within(screen.getByRole("region", { name: "API board" }));
    expect(board.getByText("Prod server")).toBeInTheDocument();
    expect(board.getByText("In use")).toBeInTheDocument();
    expect(board.getByText("CI")).toBeInTheDocument();
    expect(board.getByText("Never used")).toBeInTheDocument();
    expect(board.getByText("Send only")).toBeInTheDocument();
    // A revoked key leaves the board.
    expect(board.queryByText("Old")).toBeNull();
  });

  it("opens the reference at a group picked on the board", () => {
    state.keys = loaded([key({})]);
    render(<ApiTab />);

    fireEvent.click(
      screen.getByRole("button", { name: /Transactional email/ })
    );
    const nav = within(screen.getByRole("navigation", { name: "Endpoints" }));
    const current = nav
      .getAllByRole("button")
      .find((b) => b.getAttribute("aria-current") === "true");
    expect(current?.textContent).toMatch(/\/emails/);
  });

  it("invites a first key when there are none", () => {
    state.keys = loaded([]);
    render(<ApiTab />);

    expect(screen.getByText("No keys yet")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /Create key/ }).length).toBe(
      2
    );
  });

  it("tells a member who cannot manage keys why", () => {
    state.keys = {
      data: undefined,
      isPending: false,
      isError: true,
      error: new DeveloperApiError("Forbidden", { status: 403 }),
      refetch: vi.fn(),
    };
    render(<ApiTab />);

    expect(
      screen.getByText("Only workspace owners and admins can manage API keys.")
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Create key/ })).toBeDisabled();
  });
});
