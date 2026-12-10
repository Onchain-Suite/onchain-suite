import { describe, expect, it } from "vitest";

import { connectorFor } from "../data/connectors";
import type { ConnectorDef } from "../types/connectors";
import { ga4WorkspaceDef } from "./ga4";

describe("ga4WorkspaceDef", () => {
  const ga4 = connectorFor("ga4") as ConnectorDef;

  it("drops only the key file and the Google Cloud instructions", () => {
    const ws = ga4WorkspaceDef(ga4);
    expect(ws.fields.map((f) => f.key)).toEqual([
      "propertyId",
      "walletDimension",
      "lookbackDays",
    ]);
    expect(ws.where).toBeUndefined();
    expect(ws.intro).toBe(ga4.intro);
    // The original stays whole for "Use your own service account".
    expect(ga4.fields.map((f) => f.key)).toContain("serviceAccountKey");
    expect(ga4.where).toMatch(/Service accounts/);
  });
});
