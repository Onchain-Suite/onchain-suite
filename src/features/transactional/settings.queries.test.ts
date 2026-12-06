import { beforeEach, describe, expect, it, vi } from "vitest";

import { capabilityKeys, capabilityQueries } from "./capabilities.queries";
import { settingsKeys, settingsQueries } from "./settings.queries";

const get = vi.hoisted(() => vi.fn());
const probe = vi.hoisted(() => vi.fn());
vi.mock("./settings.service", () => ({ emailSettingsService: { get } }));
vi.mock("./capabilities.service", () => ({ capabilitiesService: { probe } }));
vi.mock("@/integrations", () => ({
  DeveloperApiError: class extends Error {
    status = 0;
  },
}));

const call = (o: { queryFn?: unknown }, ctx: object) =>
  (o.queryFn as (c: object) => Promise<unknown>).call(o, ctx);
const { signal } = new AbortController();

beforeEach(() => {
  get.mockReset();
  probe.mockReset();
});

describe("settings and capability queries", () => {
  it("keep the old key shapes", () => {
    expect(settingsKeys.detail("o")).toEqual(["emails-api", "settings", "o"]);
    expect(settingsKeys.detail(null)).toEqual(["emails-api", "settings", null]);
    expect(capabilityKeys.part("o", "otp")).toEqual([
      "emails-api",
      "capability",
      "o",
      "otp",
    ]);
  });

  it("queryKey equals the factory key", () => {
    expect(settingsQueries.detail("o").queryKey).toEqual(
      settingsKeys.detail("o")
    );
    expect(capabilityQueries.part("o", "templates").queryKey).toEqual(
      capabilityKeys.part("o", "templates")
    );
  });

  it("is disabled without an org", () => {
    expect(settingsQueries.detail(null).enabled).toBe(false);
    expect(capabilityQueries.part(null, "otp").enabled).toBe(false);
    expect(settingsQueries.detail("o").enabled).toBe(true);
  });

  it("calls the service with the right args and propagates rejection", async () => {
    get.mockResolvedValueOnce("s");
    await expect(call(settingsQueries.detail("o"), { signal })).resolves.toBe(
      "s"
    );
    expect(get).toHaveBeenCalledWith("o", signal);
    get.mockRejectedValueOnce(new Error("bad"));
    await expect(call(settingsQueries.detail("o"), { signal })).rejects.toThrow(
      "bad"
    );

    probe.mockResolvedValueOnce("available");
    await call(capabilityQueries.part("o", "settings"), { signal });
    expect(probe).toHaveBeenCalledWith("settings", "o", signal);
    probe.mockRejectedValueOnce(new Error("bad"));
    await expect(
      call(capabilityQueries.part("o", "settings"), { signal })
    ).rejects.toThrow("bad");
  });

  it("probes never go stale", () => {
    const o = capabilityQueries.part("o", "otp");
    expect(o.staleTime).toBe(Infinity);
    expect(o.gcTime).toBe(Infinity);
  });
});
