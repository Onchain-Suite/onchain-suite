import { describe, expect, it } from "vitest";

import {
  getHealthBarColor,
  getHealthColor,
} from "@/audience/utils/health-color";

describe("health color tiers", () => {
  it("maps score thresholds to success, warning and error tokens", () => {
    expect(getHealthColor(70)).toBe("text-success");
    expect(getHealthColor(69)).toBe("text-warning");
    expect(getHealthColor(40)).toBe("text-warning");
    expect(getHealthColor(39)).toBe("text-error");
    expect(getHealthBarColor(100)).toBe("bg-success");
    expect(getHealthBarColor(40)).toBe("bg-warning");
    expect(getHealthBarColor(0)).toBe("bg-error");
  });
});
