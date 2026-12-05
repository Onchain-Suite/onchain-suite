import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { audienceKeys, audienceQueries } from "./audience.service";

/*
 * One endpoint, one key: every reader of the lists endpoint shares a cache
 * entry, so mounting several of them fires a single request.
 */
const { request, get } = vi.hoisted(() => ({
  request: vi.fn(),
  get: vi.fn(),
}));
vi.mock("@/lib/api-client", () => ({ apiClient: { request, get } }));

const makeWrapper = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
};

const callsTo = (url: string) =>
  request.mock.calls.filter(([config]) => config?.url === url);

beforeEach(() => {
  request.mockReset();
  get.mockReset();
  request.mockImplementation(async (config: { url: string }) => ({
    data:
      config.url === "/audience/segments"
        ? { data: { items: [{ id: "s1", name: "Holders" }] } }
        : { data: [{ id: "t1", name: "vip" }] },
  }));
});

describe("audience list queries", () => {
  it("fetches the lists once when two readers are mounted together", async () => {
    const { client, wrapper } = makeWrapper();
    const readAll = renderHook(
      () => useQuery(audienceQueries.segments({ limit: 100 })),
      { wrapper }
    );
    const readNames = renderHook(
      () =>
        useQuery({
          ...audienceQueries.segments({ limit: 100 }),
          select: (rows) => rows.map((s) => s.name),
        }),
      { wrapper }
    );

    await waitFor(() => expect(readNames.result.current.isSuccess).toBe(true));
    expect(readNames.result.current.data).toEqual(["Holders"]);
    expect(readAll.result.current.data?.[0]?.id).toBe("s1");
    expect(callsTo("/audience/segments")).toHaveLength(1);
    expect(
      client.getQueryData(audienceKeys.segments(null, { limit: 100 }))
    ).toBeDefined();
  });

  it("keeps a different page size as a different key", () => {
    expect(audienceQueries.segments({ limit: 50 }, "o").queryKey).not.toEqual(
      audienceQueries.segments({ limit: 100 }, "o").queryKey
    );
  });

  it("fetches the tags once and normalises the envelope", async () => {
    const { wrapper } = makeWrapper();
    const a = renderHook(() => useQuery(audienceQueries.tags()), { wrapper });
    const b = renderHook(() => useQuery(audienceQueries.tags()), { wrapper });
    await waitFor(() => expect(b.result.current.isSuccess).toBe(true));
    expect(a.result.current.data).toEqual([{ id: "t1", name: "vip" }]);
    expect(callsTo("/audience/tags")).toHaveLength(1);
  });
});
