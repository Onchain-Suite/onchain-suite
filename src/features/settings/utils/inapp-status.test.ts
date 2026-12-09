import { describe, expect, it } from "vitest";

import { normalizeInAppStatus } from "./inapp-status";

describe("normalizeInAppStatus installed", () => {
  it("reads the backend's installed flag apart from live sessions", () => {
    const status = normalizeInAppStatus({
      success: true,
      data: { installed: true, activeSessions: 0 },
    });
    expect(status.installed).toBe(true);
    expect(status.sessionCount).toBe(0);
  });

  it("is null when the backend does not say", () => {
    expect(
      normalizeInAppStatus({ data: { activeSessions: 3 } }).installed
    ).toBe(null);
    expect(normalizeInAppStatus(null).installed).toBe(null);
  });
});
