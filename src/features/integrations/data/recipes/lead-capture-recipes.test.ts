import { describe, expect, it } from "vitest";

import {
  appIdForConnector,
  connectorForApp,
  LEAD_CAPTURE_RECIPES,
} from "./lead-capture-recipes";

describe("lead capture recipes", () => {
  it("are live lead capture apps that say what they read and write", () => {
    expect(LEAD_CAPTURE_RECIPES.map((r) => [r.id, r.mode])).toEqual([
      ["meta-lead-ads", "oauth"],
      ["calendly", "oauth"],
      ["wordpress", "inbound-url"],
      ["acuity", "guided-key"],
    ]);
    for (const r of LEAD_CAPTURE_RECIPES) {
      expect(r.status).toBe("live");
      expect(r.category).toBe("lead-capture");
      expect(r.whatWeWrite.join(" ")).toMatch(/Nothing else/);
      expect(r.steps?.length).toBeGreaterThan(0);
    }
  });

  it("tells Acuity users where the key is and that the API needs Premium", () => {
    const acuity = LEAD_CAPTURE_RECIPES.find((r) => r.id === "acuity");
    expect(acuity?.steps?.[0]).toContain(
      "Integrations > API > View credentials"
    );
    expect(acuity?.whoShouldConnect).toMatch(/Premium/);
  });

  it("never promises that leads become mailable", () => {
    expect(JSON.stringify(LEAD_CAPTURE_RECIPES)).not.toMatch(
      /mailable|opted in|subscribe/i
    );
  });

  it("maps the Meta card to its backend connector and back", () => {
    expect(connectorForApp("meta-lead-ads")).toBe("meta_lead_ads");
    expect(connectorForApp("calendly")).toBe("calendly");
    expect(connectorForApp("acuity")).toBe("acuity");
    expect(connectorForApp("wordpress")).toBe("wordpress");
    expect(connectorForApp("slack")).toBe("slack");
    expect(appIdForConnector("meta_lead_ads")).toBe("meta-lead-ads");
    expect(appIdForConnector("calendly")).toBe("calendly");
    expect(appIdForConnector("hubspot")).toBe("hubspot");
  });
});
