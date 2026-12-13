import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useProjectSettingsData } from "./use-project-settings-data";
import { projectSettingsService } from "@/settings/project-settings.service";
import type { ProjectSettingsFormData } from "@/settings/types/project-settings";

const org = vi.hoisted(() => ({ id: "org_1" as string | null }));
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({
    organizationId: org.id,
    orgHeaders: undefined,
    session: null,
  }),
}));

const getSettings = vi.spyOn(projectSettingsService, "getProjectSettings");

const settings = { name: "Acme" } as ProjectSettingsFormData;

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useProjectSettingsData(), { wrapper });
}

beforeEach(() => {
  vi.clearAllMocks();
  org.id = "org_1";
  getSettings.mockResolvedValue(settings);
});

describe("useProjectSettingsData", () => {
  it("is loading, then has the settings", async () => {
    const { result } = setup();
    expect(result.current.isLoading).toBe(true);
    expect(result.current.settings).toBeUndefined();

    await waitFor(() => expect(result.current.settings).toEqual(settings));
    expect(result.current.isLoading).toBe(false);
    expect(result.current.organizationId).toBe("org_1");
  });

  it("has no settings, and is not loading, when the read fails", async () => {
    getSettings.mockRejectedValue(new Error("down"));
    const { result } = setup();

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.settings).toBeUndefined();
    expect(result.current.isError).toBe(true);
  });

  it("never fetches without an organization", () => {
    org.id = null;
    const { result } = setup();

    expect(result.current.isLoading).toBe(false);
    expect(result.current.settings).toBeUndefined();
    expect(getSettings).not.toHaveBeenCalled();
  });
});
