import { describe, expect, it } from "vitest";

import { nextRotateStep } from "./inapp-identity-rotate";

describe("nextRotateStep", () => {
  it("asks first for a configured secret", () => {
    expect(nextRotateStep(null, "production", true)).toBe("confirm");
  });

  it("rotates on the second click of the same environment", () => {
    expect(nextRotateStep("production", "production", true)).toBe("rotate");
  });

  it("asks again when a different environment was pending", () => {
    expect(nextRotateStep("development", "production", true)).toBe("confirm");
  });

  it("creates a missing secret in one click", () => {
    expect(nextRotateStep(null, "development", false)).toBe("rotate");
    expect(nextRotateStep("production", "development", false)).toBe("rotate");
  });
});
