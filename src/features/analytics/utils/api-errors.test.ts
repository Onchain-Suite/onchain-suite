import { AxiosError } from "axios";
import { describe, expect, it } from "vitest";

import {
  isDashboardLimitError,
  isDashboardLockedError,
  readApiFailure,
} from "./api-errors";
import { errorMessage } from "./error-message";

const failure = (status: number, data: unknown) =>
  new AxiosError("Request failed", "ERR", undefined, undefined, {
    status,
    data,
    statusText: "",
    headers: {},
    config: {} as never,
  });

describe("api errors", () => {
  it("recognises the custom dashboard limit, nested or not", () => {
    const flat = failure(402, {
      code: "PLAN_LIMIT_EXCEEDED",
      limitKey: "customDashboards",
      message: "Over the limit",
    });
    const nested = failure(402, {
      error: { code: "PLAN_LIMIT_EXCEEDED", limitKey: "customDashboards" },
    });
    expect(isDashboardLimitError(flat)).toBe(true);
    expect(isDashboardLimitError(nested)).toBe(true);
  });

  it("does not mistake another plan limit, or another status, for it", () => {
    expect(isDashboardLimitError(failure(402, { limitKey: "seats" }))).toBe(
      false
    );
    expect(
      isDashboardLimitError(failure(500, { limitKey: "customDashboards" }))
    ).toBe(false);
    expect(isDashboardLimitError(new Error("x"))).toBe(false);
  });

  it("recognises a locked dashboard", () => {
    expect(
      isDashboardLockedError(failure(403, { code: "DASHBOARD_LOCKED" }))
    ).toBe(true);
    expect(isDashboardLockedError(failure(403, { code: "OTHER" }))).toBe(false);
  });

  it("reads the server's message, else the error's, else the fallback", () => {
    expect(
      errorMessage(
        failure(400, { message: "A chart title is up to 80 characters." }),
        "x"
      )
    ).toBe("A chart title is up to 80 characters.");
    expect(errorMessage(new Error("Nope"), "fallback")).toBe("Nope");
    expect(errorMessage(new Error(""), "fallback")).toBe("fallback");
    expect(errorMessage("string", "fallback")).toBe("fallback");
    expect(readApiFailure(new Error("x")).status).toBeNull();
  });
});
