import { describe, expect, it } from "vitest";

import { getQueryClient, makeQueryClient } from "./get-query-client";

describe("getQueryClient", () => {
  it("reuses one client in the browser", () => {
    expect(getQueryClient()).toBe(getQueryClient());
  });

  it("keeps focus and reconnect refetching off", () => {
    const { queries } = makeQueryClient().getDefaultOptions();
    expect(queries?.refetchOnWindowFocus).toBe(false);
    expect(queries?.refetchOnReconnect).toBe(false);
    expect(queries?.staleTime).toBeGreaterThan(0);
  });
});
