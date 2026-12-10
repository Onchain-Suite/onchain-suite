import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GoogleSheetsSource } from "./google-sheets-source";
import { connectorFor } from "@/integrations/data/connectors";
import { googleSheetsService } from "@/integrations/google-sheets.service";
import type { SheetsPicker } from "@/integrations/hooks/use-sheets-picker";
import type { ConnectorDef } from "@/integrations/types/connectors";

vi.mock("@/integrations/google-sheets.service", () => ({
  googleSheetsService: {
    oauthStatus: vi.fn(),
    startOauth: vi.fn(),
    disconnect: vi.fn(),
  },
}));
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({ organizationId: "org_1" }),
}));
const conn = vi.hoisted(() => ({ connection: null as null | object }));
vi.mock("@/integrations/hooks/use-connections", () => ({
  useConnection: () => ({
    organizationId: "org_1",
    canManage: true,
    isLoading: false,
    connection: conn.connection,
  }),
}));
vi.mock("../connect/connector-panel", () => ({
  ConnectorPanel: () => <div>spreadsheet id form</div>,
}));
vi.mock("./sheets-share-notice", () => ({
  SheetsShareNotice: () => <div>share with our account</div>,
}));

const oauthStatus = vi.mocked(googleSheetsService.oauthStatus);
const startOauth = vi.mocked(googleSheetsService.startOauth);
const sheets = connectorFor("googlesheets") as ConnectorDef;

const picker = (): SheetsPicker => ({
  state: { status: "idle" },
  isOpen: false,
  open: vi.fn(),
  reset: vi.fn(),
});

function renderSource(p: SheetsPicker = picker()) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <GoogleSheetsSource def={sheets} picker={p} />
    </QueryClientProvider>
  );
  return p;
}

const assign = vi.fn();
const realLocation = window.location;

beforeEach(() => {
  oauthStatus.mockReset();
  startOauth.mockReset();
  assign.mockReset();
  conn.connection = null;
  Object.defineProperty(window, "location", {
    configurable: true,
    value: { ...realLocation, href: realLocation.href, assign },
  });
});
afterEach(() => {
  Object.defineProperty(window, "location", {
    configurable: true,
    value: realLocation,
  });
});

describe("GoogleSheetsSource", () => {
  it("is today's share flow when Google sign-in is unavailable", async () => {
    oauthStatus.mockResolvedValue({
      available: false,
      connected: false,
      email: null,
    });
    renderSource();

    expect(await screen.findByText("share with our account")).toBeTruthy();
    expect(screen.getByText("spreadsheet id form")).toBeTruthy();
    expect(screen.queryByText(/Choose a sheet/)).toBeNull();
  });

  it("leads with Google and folds the share flow away", async () => {
    oauthStatus.mockResolvedValue({
      available: true,
      connected: false,
      email: null,
    });
    startOauth.mockResolvedValue("https://accounts.google.com/consent");
    renderSource();

    const choose = await screen.findByRole("button", {
      name: "Choose a sheet with Google",
    });
    expect(screen.queryByText("share with our account")).toBeNull();

    fireEvent.click(choose);
    await waitFor(() =>
      expect(assign).toHaveBeenCalledWith("https://accounts.google.com/consent")
    );
    const [[returnTo]] = startOauth.mock.calls;
    expect(returnTo).toMatch(/^\/[^/]/);
    expect(new URL(returnTo, "https://x.test").searchParams.get("source")).toBe(
      "googlesheets"
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Or share the sheet with our account",
      })
    );
    expect(screen.getByText("share with our account")).toBeTruthy();
    expect(screen.getByText("spreadsheet id form")).toBeTruthy();
  });

  it("opens the picker once signed in, and offers to sign out", async () => {
    oauthStatus.mockResolvedValue({
      available: true,
      connected: true,
      email: "me@team.xyz",
    });
    const p = renderSource();

    fireEvent.click(
      await screen.findByRole("button", { name: "Choose a sheet with Google" })
    );
    expect(p.open).toHaveBeenCalled();
    expect(startOauth).not.toHaveBeenCalled();
    expect(screen.getByText("me@team.xyz")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Disconnect Google" }));
    expect(await screen.findByText("Disconnect Google?")).toBeTruthy();
  });

  it("shows the sheet picked and the sync once connected", async () => {
    oauthStatus.mockResolvedValue({
      available: true,
      connected: true,
      email: "me@team.xyz",
    });
    conn.connection = { connector: "googlesheets", verified: true };
    renderSource({
      ...picker(),
      state: { status: "done", name: "Holders" },
    });

    expect(
      await screen.findByRole("button", { name: "Choose another sheet" })
    ).toBeTruthy();
    expect(screen.getByText("“Holders”")).toBeTruthy();
    expect(screen.getByText("spreadsheet id form")).toBeTruthy();
  });
});
