import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { channelsKeys, channelsQueries } from "./channels.queries";

const conn = vi.hoisted(() => ({
  smsWebhookSetup: vi.fn(),
  whatsappWebhookSetup: vi.fn(),
  smsManagedUsage: vi.fn(),
  smsManagedStatus: vi.fn(),
  whatsappEmbeddedSettings: vi.fn(),
}));
const ident = vi.hoisted(() => ({
  getDomainDns: vi.fn(),
  provisionDomain: vi.fn(),
}));
vi.mock("@/integrations", () => ({
  CONNECTIONS_PREFIX: ["organization", "connections"],
  connectionsService: conn,
}));
vi.mock("@/settings", () => ({ senderIdentitiesService: ident }));

const client = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } });
const P = ["organization", "connections"];

beforeEach(() => vi.resetAllMocks());

describe("channelsKeys", () => {
  it("keeps the exact shapes the inline literals had", () => {
    expect(channelsKeys.smsWebhook("o")).toEqual([...P, "sms", "webhook", "o"]);
    expect(channelsKeys.whatsappWebhook("o")).toEqual([
      ...P,
      "whatsapp",
      "webhook",
      "o",
    ]);
    expect(channelsKeys.smsUsage("o")).toEqual([...P, "sms", "usage", "o"]);
    expect(channelsKeys.smsManaged("o")).toEqual([...P, "sms", "managed", "o"]);
    expect(channelsKeys.whatsappEmbedded("o")).toEqual([
      ...P,
      "whatsapp",
      "embedded",
      "o",
    ]);
    expect(channelsKeys.domainDns("d1")).toEqual([
      "channels",
      "sender-domain-dns",
      "d1",
    ]);
    expect(channelsKeys.domainProvision("d1")).toEqual([
      "channels",
      "sender-domain-provision",
      "d1",
    ]);
  });

  it("every connection read sits under the connections prefix", () => {
    for (const k of [
      channelsKeys.smsWebhook("o"),
      channelsKeys.whatsappWebhook("o"),
      channelsKeys.smsUsage("o"),
      channelsKeys.smsManaged("o"),
      channelsKeys.whatsappEmbedded("o"),
    ]) {
      expect(k.slice(0, 2)).toEqual(P);
    }
  });

  it("each domain owns its own DNS entry", () => {
    expect(channelsKeys.domainDns("a")).not.toEqual(
      channelsKeys.domainDns("b")
    );
  });
});

describe("channelsQueries", () => {
  it("queryKey equals the factory key", () => {
    expect(channelsQueries.smsUsage("o").queryKey).toEqual(
      channelsKeys.smsUsage("o")
    );
    expect(channelsQueries.domainDns("d", "o").queryKey).toEqual(
      channelsKeys.domainDns("d")
    );
    expect(channelsQueries.domainProvision("d", "o").queryKey).toEqual(
      channelsKeys.domainProvision("d")
    );
  });

  it("calls the connection service with the org (undefined when null)", async () => {
    conn.smsWebhookSetup.mockResolvedValue({ url: "u" });
    await client().fetchQuery(channelsQueries.smsWebhook("o"));
    expect(conn.smsWebhookSetup).toHaveBeenCalledWith("o");
    conn.smsManagedStatus.mockResolvedValue({ enabled: false });
    await client().fetchQuery(channelsQueries.smsManaged(null));
    expect(conn.smsManagedStatus).toHaveBeenCalledWith(undefined);
  });

  it("provisions through the identities service", async () => {
    ident.provisionDomain.mockResolvedValue({});
    await client().fetchQuery(channelsQueries.domainProvision("d", "o"));
    expect(ident.provisionDomain).toHaveBeenCalledWith("d", "o");
  });

  it("propagates a service rejection", async () => {
    conn.whatsappEmbeddedSettings.mockRejectedValue(new Error("down"));
    await expect(
      client().fetchQuery(channelsQueries.whatsappEmbedded("o"))
    ).rejects.toThrow("down");
    ident.getDomainDns.mockRejectedValue(new Error("dns"));
    await expect(
      client().fetchQuery(channelsQueries.domainDns("d", "o"))
    ).rejects.toThrow("dns");
  });
});
