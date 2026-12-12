import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useProjectSettingsWriter } from "./use-project-settings-writer";
import {
  projectSettingsQueries,
  projectSettingsService,
} from "@/settings/project-settings.service";
import type { ProjectSettingsFormData } from "@/settings/types/project-settings";

const save = vi.spyOn(projectSettingsService, "saveProjectSettings");

const settings: ProjectSettingsFormData = {
  name: "Acme",
  email: "a@b.co",
  phone: "",
  taxId: "",
  address: "",
  timezone: "UTC",
  tokenTicker: "ACME",
  primaryChains: [],
  contractAddresses: [],
  treasuryWallets: [],
  teamWallets: [],
};

function setup(
  orgId: string | null,
  current: ProjectSettingsFormData | undefined
) {
  const client = new QueryClient();
  const setData = vi.spyOn(client, "setQueryData");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return {
    ...renderHook(() => useProjectSettingsWriter(orgId, current), { wrapper }),
    setData,
  };
}

beforeEach(() => vi.clearAllMocks());

describe("useProjectSettingsWriter", () => {
  it("saves the loaded settings with the patch applied, for the org", async () => {
    save.mockImplementation(async (values) => values);
    const { result } = setup("org_1", settings);

    const saved = await result.current.save({ name: "New" });

    expect(save).toHaveBeenCalledWith({ ...settings, name: "New" }, "org_1");
    expect(saved.name).toBe("New");
  });

  it("passes no org id when there is none", async () => {
    save.mockImplementation(async (values) => values);
    const { result } = setup(null, settings);

    await result.current.save({});

    expect(save).toHaveBeenCalledWith(settings, undefined);
  });

  it("rejects, and saves nothing, when the settings never loaded", async () => {
    const { result } = setup("org_1", undefined);

    await expect(result.current.save({ name: "New" })).rejects.toThrow(
      "Project settings not loaded yet"
    );
    expect(save).not.toHaveBeenCalled();
  });

  it("passes a service rejection through", async () => {
    save.mockRejectedValue(new Error("Unsupported chains"));
    const { result } = setup("org_1", settings);

    await expect(result.current.save({})).rejects.toThrow("Unsupported chains");
  });

  it("writes the saved document under the settings key", () => {
    const { result, setData } = setup("org_1", settings);

    result.current.remember(settings);

    expect(setData).toHaveBeenCalledWith(
      projectSettingsQueries.detail("org_1").queryKey,
      settings
    );
  });
});
