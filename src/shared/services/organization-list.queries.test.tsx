import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useMyOrgRole } from "@/hooks/client/use-my-org-role";
import { getQueryClient } from "@/lib/query";
import type * as UtilsModule from "@/lib/utils";

import {
  loadOrganizations,
  organizationListKeys,
  organizationListQueries,
  organizationListSelectors,
  resetOrganizationListCache,
} from "./organization-list.service";

/*
 * One endpoint, one key: every reader of `GET /organization/list` shares a
 * cache entry, so mounting several of them fires a single request.
 */
const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("@/lib/api-client", () => ({ apiClient: { get } }));
vi.mock("@/lib/utils", async (importOriginal) => ({
  ...(await importOriginal<typeof UtilsModule>()),
  getSelectedOrganizationId: () => "org_1",
}));

const listCalls = () =>
  get.mock.calls.filter(([url]) => url === "/organization/list");

const makeWrapper = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
};

beforeEach(() => {
  resetOrganizationListCache();
  get.mockReset();
  get.mockResolvedValue({
    data: {
      data: [
        { id: "org_1", name: "One", slug: "one", role: "admin" },
        { id: "org_2", name: "Two", slug: "two", role: "viewer" },
      ],
    },
  });
});

describe("organization list queries", () => {
  it("fetches once when two role readers are mounted together", async () => {
    const { client, wrapper } = makeWrapper();
    const first = renderHook(() => useMyOrgRole(), { wrapper });
    const second = renderHook(() => useMyOrgRole(), { wrapper });

    await waitFor(() => expect(first.result.current.loading).toBe(false));
    await waitFor(() => expect(second.result.current.loading).toBe(false));
    expect(first.result.current.role).toBe("ADMIN");
    expect(second.result.current.role).toBe("ADMIN");
    expect(listCalls()).toHaveLength(1);
    expect(client.getQueryData(organizationListKeys.all)).toHaveLength(2);
  });

  it("derives the role with select: unknown stays null, never a guess", () => {
    const orgs = [{ id: "org_1", name: "", slug: "", role: "owner" }];
    expect(organizationListSelectors.roleIn("org_1")(orgs)).toBe("OWNER");
    expect(organizationListSelectors.roleIn("org_9")(orgs)).toBeNull();
    expect(
      organizationListSelectors.roleIn("org_1")([
        { id: "org_1", name: "", slug: "" },
      ])
    ).toBeNull();
  });

  it("has one key for the list endpoint", () => {
    expect(organizationListQueries.list().queryKey).toEqual(
      organizationListKeys.all
    );
  });

  it("writes a forced refresh into the shared query entry", async () => {
    // The app's provider uses the browser singleton, so the switcher's forced
    // read must land there for every reader to see it.
    getQueryClient().setQueryData(organizationListKeys.all, []);
    await loadOrganizations(true);
    expect(
      getQueryClient().getQueryData(organizationListKeys.all)
    ).toHaveLength(2);
  });
});
