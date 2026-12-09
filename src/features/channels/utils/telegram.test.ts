import { describe, expect, it } from "vitest";

import { telegramOptInSince } from "./telegram";

describe("telegramOptInSince", () => {
  it("reads the registration date off the connection config", () => {
    const at = telegramOptInSince({
      config: { webhookRegisteredAt: "2026-12-09T10:00:00.000Z" },
    });
    expect(at?.toISOString()).toBe("2026-12-09T10:00:00.000Z");
  });

  it("is null with no connection, no stamp, or a value that is not a date", () => {
    expect(telegramOptInSince(null)).toBeNull();
    expect(telegramOptInSince({ config: {} })).toBeNull();
    expect(
      telegramOptInSince({ config: { webhookRegisteredAt: "soon" } })
    ).toBeNull();
    expect(
      telegramOptInSince({ config: { webhookRegisteredAt: 1 } })
    ).toBeNull();
  });
});
