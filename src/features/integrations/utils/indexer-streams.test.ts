import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { IndexerStreamEndpoint } from "../contracts";
import {
  INDEXER_PROVIDER_COPY,
  INDEXER_PROVIDERS,
  indexerDeliveryStatus,
  initialIndexerProvider,
  isWaitingForDelivery,
  toIndexerStreamEndpoint,
  toIndexerStreamEndpoints,
  upsertIndexerEndpoint,
} from "./indexer-streams";

const endpoint = (
  over: Partial<IndexerStreamEndpoint> = {}
): IndexerStreamEndpoint => ({
  provider: "alchemy",
  url: "https://api.onchainsuite.com/api/v1/integrations/indexer/hooks/tok_1",
  hasSigningSecret: false,
  signatureSupported: true,
  createdAt: "2026-12-11T10:00:00Z",
  lastDeliveryAt: null,
  deliveryCount: 0,
  ...over,
});

describe("INDEXER_PROVIDER_COPY", () => {
  it("covers every provider with a place to paste and a secret label", () => {
    expect(INDEXER_PROVIDERS).toEqual([
      "alchemy",
      "quicknode",
      "goldsky",
      "moralis",
    ]);
    for (const p of INDEXER_PROVIDERS) {
      expect(INDEXER_PROVIDER_COPY[p].where, p).toBeTruthy();
      expect(INDEXER_PROVIDER_COPY[p].secretLabel, p).toBeTruthy();
    }
    expect(INDEXER_PROVIDER_COPY.alchemy.secretLabel).toBe("Signing key");
    expect(INDEXER_PROVIDER_COPY.moralis.secretLabel).toBe("Streams secret");
    expect(INDEXER_PROVIDER_COPY.quicknode.secretLabel).toBe("Security token");
    expect(INDEXER_PROVIDER_COPY.goldsky.secretLabel).toBe("Webhook secret");
  });

  // Alchemy and Moralis cannot send headers; that is why the URL exists.
  it("offers the header route only to providers that can send headers", () => {
    const withHeaders = INDEXER_PROVIDERS.filter(
      (p) => INDEXER_PROVIDER_COPY[p].sendsHeaders
    );
    expect(withHeaders).toEqual(["quicknode", "goldsky"]);
  });

  it("uses no em-dash in the copy", () => {
    for (const p of INDEXER_PROVIDERS) {
      expect(JSON.stringify(INDEXER_PROVIDER_COPY[p])).not.toContain(
        String.fromCharCode(0x2014)
      );
    }
  });
});

describe("toIndexerStreamEndpoint", () => {
  it("reads a full endpoint", () => {
    expect(toIndexerStreamEndpoint(endpoint())).toEqual(endpoint());
  });

  it("drops an unknown provider or a missing URL", () => {
    expect(
      toIndexerStreamEndpoint({ ...endpoint(), provider: "x" })
    ).toBeNull();
    expect(toIndexerStreamEndpoint({ ...endpoint(), url: " " })).toBeNull();
    expect(toIndexerStreamEndpoint(null)).toBeNull();
  });

  it("defaults loose fields safely", () => {
    expect(
      toIndexerStreamEndpoint({
        provider: "moralis",
        url: " https://x/y ",
        deliveryCount: "nope",
        lastDeliveryAt: "",
      })
    ).toEqual({
      provider: "moralis",
      url: "https://x/y",
      hasSigningSecret: false,
      signatureSupported: false,
      createdAt: "",
      lastDeliveryAt: null,
      deliveryCount: 0,
    });
  });
});

describe("toIndexerStreamEndpoints", () => {
  it("keeps well-formed entries in picker order, one per provider", () => {
    const list = toIndexerStreamEndpoints([
      endpoint({ provider: "moralis" }),
      { provider: "nope", url: "x" },
      endpoint({ provider: "alchemy" }),
    ]);
    expect(list.map((e) => e.provider)).toEqual(["alchemy", "moralis"]);
  });

  it("reads an `endpoints` wrapper and anything else as empty", () => {
    expect(
      toIndexerStreamEndpoints({ endpoints: [endpoint()] }).map(
        (e) => e.provider
      )
    ).toEqual(["alchemy"]);
    expect(toIndexerStreamEndpoints("nope")).toEqual([]);
  });
});

describe("upsertIndexerEndpoint", () => {
  it("replaces the provider's entry or adds it, in picker order", () => {
    const a = endpoint();
    const m = endpoint({ provider: "moralis" });
    const g = endpoint({ provider: "goldsky" });
    expect(upsertIndexerEndpoint([a, m], g).map((e) => e.provider)).toEqual([
      "alchemy",
      "goldsky",
      "moralis",
    ]);
    const rotated = endpoint({ url: "https://new" });
    expect(upsertIndexerEndpoint([a, m], rotated)[0]).toBe(rotated);
    expect(upsertIndexerEndpoint(null, a)).toEqual([a]);
  });
});

describe("indexerDeliveryStatus", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-11T12:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("waits until the first delivery", () => {
    expect(isWaitingForDelivery(endpoint())).toBe(true);
    expect(indexerDeliveryStatus(endpoint())).toBe(
      "Waiting for the first delivery"
    );
  });

  it("names the last delivery and the count", () => {
    const e = endpoint({
      lastDeliveryAt: "2026-12-11T11:55:00Z",
      deliveryCount: 1240,
    });
    expect(isWaitingForDelivery(e)).toBe(false);
    expect(indexerDeliveryStatus(e)).toBe(
      "Last delivery 5 minutes ago, 1,240 deliveries"
    );
    expect(indexerDeliveryStatus({ ...e, deliveryCount: 1 })).toMatch(
      /, 1 delivery$/
    );
  });
});

describe("initialIndexerProvider", () => {
  it("opens on the first provider with a URL, else Alchemy", () => {
    expect(initialIndexerProvider(null)).toBe("alchemy");
    expect(initialIndexerProvider([])).toBe("alchemy");
    expect(initialIndexerProvider([endpoint({ provider: "goldsky" })])).toBe(
      "goldsky"
    );
  });
});
