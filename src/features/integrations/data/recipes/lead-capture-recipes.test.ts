import { describe, expect, it } from "vitest";

import {
  appIdForConnector,
  connectorForApp,
  LEAD_CAPTURE_RECIPES,
} from "./lead-capture-recipes";

describe("lead capture recipes", () => {
  it("are live OAuth lead capture apps that say what they read and write", () => {
    expect(LEAD_CAPTURE_RECIPES.map((r) => r.id)).toEqual([
      "meta-lead-ads",
      "calendly",
    ]);
    for (const r of LEAD_CAPTURE_RECIPES) {
      expect(r.status).toBe("live");
      expect(r.mode).toBe("oauth");
      expect(r.category).toBe("lead-capture");
      expect(r.whatWeWrite.join(" ")).toMatch(/Nothing else/);
    }
  });

  it("never promises that leads become mailable", () => {
    expect(JSON.stringify(LEAD_CAPTURE_RECIPES)).not.toMatch(
      /mailable|opted in|subscribe/i
    );
  });

  it("maps the Meta card to its backend connector and back", () => {
    expect(connectorForApp("meta-lead-ads")).toBe("meta_lead_ads");
    expect(connectorForApp("calendly")).toBe("calendly");
    expect(connectorForApp("slack")).toBe("slack");
    expect(appIdForConnector("meta_lead_ads")).toBe("meta-lead-ads");
    expect(appIdForConnector("calendly")).toBe("calendly");
    expect(appIdForConnector("hubspot")).toBe("hubspot");
  });
});
