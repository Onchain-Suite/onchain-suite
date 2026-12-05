import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, renderHook, waitFor } from "@testing-library/react";
import type React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ContractAddressNudge } from "./components/contract-address-nudge";
import {
  projectSettingsKeys,
  projectSettingsQueries,
} from "./project-settings.service";
import { useWorkspaceMode } from "@/features/onboarding";

/*
 * One endpoint, one key: every reader of project settings shares a cache
 * entry, so mounting several of them fires a single request.
 */
const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("@/lib/api-client", () => ({
  apiClient: { get, put: vi.fn(), request: vi.fn(async () => ({ data: {} })) },
}));
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({ organizationId: "org_1" }),
}));
vi.mock("@/features/dashboard", () => ({
  useOrganizationId: () => ({ organizationId: "org_1", isSynced: true }),
}));

const projectSettingsCalls = () =>
  get.mock.calls.filter(([url]) => url === "/organization/project-settings");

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
  get.mockReset();
  get.mockResolvedValue({
    data: {
      data: {
        contractAddresses: [{ chain: "eth-mainnet", address: "0xabc" }],
      },
    },
  });
});

describe("project settings queries", () => {
  it("fetches once when the workspace-mode hook and the contract nudge are both mounted", async () => {
    const { client, wrapper } = makeWrapper();
    const mode = renderHook(() => useWorkspaceMode(), { wrapper });
    render(<ContractAddressNudge context="intelligence" />, { wrapper });

    await waitFor(() => expect(mode.result.current.isLoading).toBe(false));
    expect(mode.result.current.signals.hasTrackedContract).toBe(true);
    expect(projectSettingsCalls()).toHaveLength(1);
    expect(
      client.getQueryData(projectSettingsKeys.detail("org_1"))
    ).toBeDefined();
  });

  it("keys the request by the org it is made for", () => {
    expect(projectSettingsQueries.detail("org_9").queryKey).toEqual(
      projectSettingsKeys.detail("org_9")
    );
    expect(projectSettingsQueries.supportedChains("org_9").queryKey).toEqual(
      projectSettingsKeys.supportedChains("org_9")
    );
  });
});
