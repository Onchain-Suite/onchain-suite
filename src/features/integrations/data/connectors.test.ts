import { describe, expect, it } from "vitest";

import { connectorFor, CONNECTORS } from "./connectors";
import { MIGRATIONS } from "./migrations";
import { SOURCES } from "./sources";

const keys = (id: string) => connectorFor(id)?.fields.map((f) => f.key);

describe("connectors", () => {
  it("has one definition per backend id", () => {
    const ids = [...CONNECTORS.keys()];
    expect(new Set(ids).size).toBe(ids.length);
  });

  // The server could import from these four and the Migrate tab did not know,
  // so their cards read "Comes in as a CSV export".
  it("connects every migration the server has an importer for", () => {
    expect(connectorFor("klaviyo")).toMatchObject({ action: "migrate" });
    expect(connectorFor("paragraph")).toMatchObject({ action: "migrate" });
    expect(connectorFor("customerio")).toMatchObject({
      action: "migrate-async",
    });
    expect(connectorFor("braze")).toMatchObject({ action: "migrate-async" });
    for (const id of ["klaviyo", "paragraph", "customerio", "braze"]) {
      expect(MIGRATIONS.some((m) => m.id === id)).toBe(true);
    }
  });

  it("gives Formo, a subgraph and an RPC endpoint a connect form", () => {
    expect(connectorFor("formo")).toMatchObject({ action: "identity-sync" });
    expect(connectorFor("subgraph")).toMatchObject({ action: "identity-sync" });
    expect(connectorFor("rpc")).toMatchObject({ action: "data-sync" });
    for (const id of ["formo", "subgraph", "rpc"]) {
      expect(SOURCES.some((s) => s.id === id)).toBe(true);
    }
  });

  // Free public RPCs rate-limit or block servers, so the hint asks for a keyed one.
  it("asks for an RPC endpoint with the person's own API key", () => {
    const hint = connectorFor("rpc")?.fields.find(
      (f) => f.key === "rpcUrl"
    )?.hint;
    expect(hint).toMatch(/own API key/);
    expect(hint).toMatch(/rate-limit or block servers/);
  });

  // The backend stores the body as given and each verifier reads these exact
  // keys, so a renamed field here is a connection that can never verify.
  it("sends the field names each backend verifier reads", () => {
    expect(keys("klaviyo")).toEqual(["apiKey"]);
    expect(keys("paragraph")).toEqual(["apiKey"]);
    expect(keys("customerio")).toEqual(["apiKey", "segmentId", "region"]);
    expect(keys("braze")).toEqual(["baseUrl", "apiKey", "segmentId"]);
    expect(keys("formo")).toEqual(["apiKey"]);
    expect(keys("thirdweb")).toEqual(["secretKey", "clientId"]);
    expect(keys("clerk")).toEqual(["secretKey"]);
    expect(keys("para")).toEqual(["apiKey", "environment"]);
    expect(keys("cdp")).toEqual(["apiKeyId", "apiKeySecret"]);
    expect(keys("subgraph")).toEqual(["subgraphUrl", "entity", "walletField"]);
    expect(keys("rpc")).toEqual(["rpcUrl", "contractAddress", "startBlock"]);
    expect(keys("ga4")).toEqual([
      "propertyId",
      "serviceAccountKey",
      "walletDimension",
      "lookbackDays",
    ]);
  });

  it("marks only the syncs the server also runs on a schedule", () => {
    const scheduled = [...CONNECTORS.values()]
      .filter((c) => c.scheduled)
      .map((c) => c.id)
      .sort();
    expect(scheduled).toEqual([
      "cdp",
      "clerk",
      "dynamic",
      "ga4",
      "para",
      "privy",
      "rpc",
      "thirdweb",
    ]);
  });

  // thirdweb used to be key-check only; it now pulls users like Privy.
  it("connects thirdweb as a user sync: secret key required, client id optional", () => {
    const tw = connectorFor("thirdweb");
    expect(tw).toMatchObject({ action: "identity-sync", scheduled: true });
    const fields = Object.fromEntries(
      (tw?.fields ?? []).map((f) => [f.key, f])
    );
    expect(fields.secretKey).toMatchObject({ type: "secret", required: true });
    expect(fields.clientId).toMatchObject({ type: "text", required: false });
    expect(SOURCES.find((s) => s.id === "thirdweb")).toMatchObject({
      freshness: "scheduled",
    });
  });

  it("connects GA4 with a secret key file and two optional fields", () => {
    const ga4 = connectorFor("ga4");
    expect(ga4).toMatchObject({ action: "data-sync", scheduled: true });
    const fields = Object.fromEntries(
      (ga4?.fields ?? []).map((f) => [f.key, f])
    );
    expect(fields.propertyId).toMatchObject({ type: "text", required: true });
    expect(fields.serviceAccountKey).toMatchObject({
      type: "secret",
      required: true,
    });
    expect(fields.walletDimension?.required).toBe(false);
    expect(fields.lookbackDays?.required).toBe(false);
    // Spindl has no API to read, so it is a push source, not a connect form.
    expect(connectorFor("spindl")).toBeNull();
  });

  it("connects Para with a secret key and an environment choice", () => {
    const para = connectorFor("para");
    expect(para).toMatchObject({ action: "identity-sync", scheduled: true });
    const [apiKey, environment] = para?.fields ?? [];
    expect(apiKey).toMatchObject({ type: "secret", required: true });
    expect(environment).toMatchObject({
      type: "select",
      required: true,
      defaultValue: "production",
    });
    expect(environment?.options?.map((o) => o.value)).toEqual([
      "production",
      "beta",
    ]);
  });

  // CDP secrets can be a multi-line PEM, so the secret is a textarea.
  it("connects Coinbase CDP with a key id and a multi-line secret", () => {
    const cdp = connectorFor("cdp");
    expect(cdp).toMatchObject({
      label: "Coinbase CDP",
      action: "identity-sync",
      scheduled: true,
    });
    expect(cdp?.fields[1]).toMatchObject({
      type: "secret",
      multiline: true,
      required: true,
    });
  });

  // No user API: their wallets come in through our SDK, so there is no
  // connector, and a key an org saved before is simply not read.
  it("has no connector for Web3Auth, Reown or Magic", () => {
    for (const id of ["web3auth", "reown", "magic"]) {
      expect(connectorFor(id), id).toBeNull();
    }
  });

  it("still resolves the catalog ids that differ from the backend's", () => {
    expect(connectorFor("sheets")?.id).toBe("googlesheets");
    expect(connectorFor("convertkit")?.id).toBe("kit");
    expect(connectorFor("substack")).toBeNull();
  });
});
