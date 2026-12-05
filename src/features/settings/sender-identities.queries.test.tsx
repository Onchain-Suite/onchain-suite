import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { senderIdentitiesQueries } from "./sender-identities.service";

/*
 * The identities list joins domain authentication. It reads that through the
 * domain-authentication query, so a screen showing both (the setup checklist
 * next to a sender picker) asks for the authentication URL once.
 */
const { request } = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock("@/lib/api-client", () => ({ apiClient: { request } }));

const AUTH_URL = "/sender-identities/domains/authentication";
const callsTo = (url: string) =>
  request.mock.calls.filter(([config]) => config.url === url);

const makeWrapper = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 60_000 } },
  });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return wrapper;
};

beforeEach(() => {
  request.mockReset();
  request.mockImplementation(async (config: { url: string }) =>
    config.url === AUTH_URL
      ? { data: { data: [] } }
      : {
          data: {
            data: [{ id: "s1", email: "hi@acme.xyz", status: "verified" }],
          },
        }
  );
});

describe("sender identities queries", () => {
  it("fetches domain authentication once for the list and its own reader", async () => {
    const wrapper = makeWrapper();
    const auth = renderHook(
      () => useQuery(senderIdentitiesQueries.domainAuthentication("org_1")),
      { wrapper }
    );
    const list = renderHook(
      () => useQuery(senderIdentitiesQueries.list("org_1")),
      { wrapper }
    );

    await waitFor(() => expect(list.result.current.isSuccess).toBe(true));
    await waitFor(() => expect(auth.result.current.isSuccess).toBe(true));
    expect(callsTo(AUTH_URL)).toHaveLength(1);
    expect(callsTo("/sender-identities")).toHaveLength(1);
  });

  it("still lists identities when domain authentication fails", async () => {
    request.mockImplementation(async (config: { url: string }) => {
      if (config.url === AUTH_URL) throw new Error("down");
      return {
        data: {
          data: [{ id: "s1", email: "hi@acme.xyz", status: "verified" }],
        },
      };
    });
    const list = renderHook(
      () => useQuery(senderIdentitiesQueries.list("org_1")),
      { wrapper: makeWrapper() }
    );

    await waitFor(() => expect(list.result.current.isSuccess).toBe(true));
    expect(list.result.current.data).toHaveLength(1);
  });
});
