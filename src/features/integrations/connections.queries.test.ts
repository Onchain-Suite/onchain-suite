import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  CONNECTIONS_PREFIX,
  connectionsKeys,
  connectionsQueries,
} from "./connections.queries";

const svc = vi.hoisted(() => ({
  list: vi.fn(),
  eventsCatalog: vi.fn(),
  status: vi.fn(),
  oauthStatus: vi.fn(),
  serviceAccount: vi.fn(),
}));
vi.mock("./connections.service", () => ({ connectionsService: svc }));
vi.mock("./connector-runs.service", () => ({ connectorRunsService: svc }));
vi.mock("./events.service", () => ({
  eventsService: { catalog: svc.eventsCatalog },
}));
vi.mock("./google-sheets.service", () => ({
  googleSheetsService: { config: vi.fn(), oauthStatus: svc.oauthStatus },
}));
vi.mock("./ga4.service", () => ({
  ga4Service: { serviceAccount: svc.serviceAccount },
}));

const client = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } });

beforeEach(() => vi.resetAllMocks());

describe("connectionsKeys", () => {
  it("keeps the exact shapes the inline literals had", () => {
    expect(CONNECTIONS_PREFIX).toEqual(["organization", "connections"]);
    expect(connectionsKeys.list("o")).toEqual([
      "organization",
      "connections",
      "all",
      "o",
    ]);
    expect(connectionsKeys.run("o", "hubspot")).toEqual([
      "organization",
      "integrations",
      "run",
      "o",
      "hubspot",
    ]);
    expect(connectionsKeys.eventsCatalog("o")).toEqual([
      "events",
      "catalog",
      "o",
    ]);
  });

  it("the connections prefix refreshes the list", () => {
    expect(connectionsKeys.list("o").slice(0, 2)).toEqual(connectionsKeys.all);
  });

  it("Google sign-in and the GA4 account are not re-read by a save", () => {
    expect(connectionsKeys.sheetsOauth("o")).toEqual([
      "organization",
      "integrations",
      "google-sheets-oauth",
      "o",
    ]);
    expect(connectionsKeys.ga4ServiceAccount("o").slice(0, 2)).not.toEqual(
      connectionsKeys.all
    );
  });

  it("a run is not under the connections prefix", () => {
    expect(connectionsKeys.run("o", "x").slice(0, 2)).not.toEqual(
      connectionsKeys.all
    );
  });
});

describe("connectionsQueries", () => {
  it("queryKey equals the factory key", () => {
    expect(connectionsQueries.list("o").queryKey).toEqual(
      connectionsKeys.list("o")
    );
    expect(connectionsQueries.run("o", "x").queryKey).toEqual(
      connectionsKeys.run("o", "x")
    );
    expect(connectionsQueries.eventsCatalog("o").queryKey).toEqual(
      connectionsKeys.eventsCatalog("o")
    );
  });

  it("list calls the service with no connector filter and the org", async () => {
    svc.list.mockResolvedValue([]);
    await client().fetchQuery(connectionsQueries.list("o"));
    expect(svc.list).toHaveBeenCalledWith(undefined, "o");
  });

  it("run passes connector, an abort signal and the org", async () => {
    svc.status.mockResolvedValue({ state: "idle" });
    await client().fetchQuery(connectionsQueries.run("o", "hubspot"));
    expect(svc.status).toHaveBeenCalledWith(
      "hubspot",
      expect.any(AbortSignal),
      "o"
    );
  });

  it("reads Google sign-in and the GA4 account for the org, without retry", async () => {
    svc.oauthStatus.mockResolvedValue({ available: false });
    svc.serviceAccount.mockResolvedValue({ available: false });
    await client().fetchQuery(connectionsQueries.sheetsOauth("o"));
    await client().fetchQuery(connectionsQueries.ga4ServiceAccount("o"));
    expect(svc.oauthStatus).toHaveBeenCalledWith("o");
    expect(svc.serviceAccount).toHaveBeenCalledWith("o");
    expect(connectionsQueries.sheetsOauth("o").retry).toBe(false);
    expect(connectionsQueries.ga4ServiceAccount("o").retry).toBe(false);
  });

  it("propagates a service rejection", async () => {
    svc.eventsCatalog.mockRejectedValue(new Error("nope"));
    await expect(
      client().fetchQuery(connectionsQueries.eventsCatalog("o"))
    ).rejects.toThrow("nope");
  });
});
