import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  normalizeProjectSettings,
  type ProjectSettingsFormData,
  projectSettingsKeys,
  projectSettingsQueries,
  projectSettingsSelectors,
  projectSettingsService as service,
  toSavePayload,
} from "./project-settings.service";

const { get, put } = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn() }));
vi.mock("@/lib/api-client", () => ({ apiClient: { get, put } }));

const HEADERS = { "x-org-id": "org_1", "x-onchain-silent-error": "1" };
const SILENT_ONLY = { "x-onchain-silent-error": "1" };

const DEFAULTS: ProjectSettingsFormData = {
  name: "",
  email: "",
  phone: "",
  taxId: "",
  address: "",
  timezone: "UTC",
  tokenTicker: "",
  primaryChains: [],
  contractAddresses: [],
  treasuryWallets: [],
  teamWallets: [],
  revealContactEmails: true,
};

const form = (over: Partial<ProjectSettingsFormData> = {}) => ({
  ...DEFAULTS,
  ...over,
});

const httpError = (data: unknown, message = "Request failed") =>
  Object.assign(new Error(message), { response: { status: 400, data } });

const clearCookie = () => {
  document.cookie = "onchain.selectedOrgId=; max-age=0; path=/";
};

beforeEach(() => {
  get.mockReset();
  put.mockReset();
  clearCookie();
});

describe("project settings service: getSupportedChains", () => {
  it("gets the supported chains with the org header and normalizes them", async () => {
    get.mockResolvedValue({
      data: {
        success: true,
        data: {
          chains: [
            {
              slug: "base",
              label: "Base",
              family: "evm",
              testnet: false,
              foundational: true,
              streaming: false,
              streamingChainName: "base-mainnet",
              aliases: ["base-main", " ", 3],
            },
            { name: "solana" },
            { slug: " " },
            null,
          ],
        },
      },
    });
    const chains = await service.getSupportedChains("org_1");
    expect(get).toHaveBeenCalledWith(
      "/organization/project-settings/supported-chains",
      { headers: HEADERS }
    );
    expect(chains).toEqual([
      {
        slug: "base",
        label: "Base",
        family: "evm",
        testnet: false,
        foundational: true,
        streaming: false,
        streamingChainName: "base-mainnet",
        aliases: ["base-main"],
      },
      {
        slug: "solana",
        label: "solana",
        family: "evm",
        testnet: false,
        foundational: undefined,
        streaming: undefined,
        streamingChainName: null,
        aliases: [],
      },
    ]);
  });

  it("accepts a bare array and the legacy chain key", async () => {
    get.mockResolvedValue({
      data: { data: [{ chain: "eth-mainnet", testnet: 1 }] },
    });
    const chains = await service.getSupportedChains("org_1");
    expect(chains).toHaveLength(1);
    expect(chains[0]).toMatchObject({
      slug: "eth-mainnet",
      label: "eth-mainnet",
      testnet: true,
    });
  });

  it("returns an empty list for a null, empty or malformed envelope", async () => {
    for (const body of [
      { success: true, data: null },
      {},
      undefined,
      { data: { chains: "nope" } },
      { data: "nope" },
    ]) {
      get.mockResolvedValue({ data: body });
      expect(await service.getSupportedChains("org_1")).toEqual([]);
    }
  });

  it("omits the org header without an org and uses the cookie when set", async () => {
    get.mockResolvedValue({ data: { data: [] } });
    await service.getSupportedChains();
    expect(get.mock.calls[0][1]).toEqual({ headers: SILENT_ONLY });
    document.cookie = "onchain.selectedOrgId=cookie_org; path=/";
    await service.getSupportedChains();
    expect(get.mock.calls[1][1]).toEqual({
      headers: { "x-org-id": "cookie_org", ...SILENT_ONLY },
    });
  });

  it("rejects with the backend message and keeps the cause", async () => {
    get.mockRejectedValue(new Error("down"));
    await expect(service.getSupportedChains("org_1")).rejects.toThrow("down");
    const cause = httpError({ error: { message: "No chains" } });
    get.mockRejectedValue(cause);
    const error = await service.getSupportedChains("org_1").catch((e) => e);
    expect(error.message).toBe("No chains");
    expect(error.cause).toBe(cause);
  });
});

describe("project settings service: getProjectSettings", () => {
  it("gets the settings and normalizes the envelope", async () => {
    get.mockResolvedValue({
      data: {
        success: true,
        data: { projectName: " Acme ", timezone: "Europe/Paris" },
      },
    });
    const settings = await service.getProjectSettings("org_1");
    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith("/organization/project-settings", {
      headers: HEADERS,
    });
    expect(settings).toMatchObject({
      name: "Acme",
      timezone: "Europe/Paris",
      revealContactEmails: true,
    });
  });

  it("returns defaults for an empty or non-object body", async () => {
    get.mockResolvedValue({ data: undefined });
    expect(await service.getProjectSettings("org_1")).toEqual(DEFAULTS);
    get.mockResolvedValue({ data: "nope" });
    expect(await service.getProjectSettings("org_1")).toEqual(DEFAULTS);
  });

  it("reads an envelope with null data as empty, not as the raw body", async () => {
    get.mockResolvedValue({
      data: { success: true, data: null, projectName: "Raw" },
    });
    expect(await service.getProjectSettings("org_1")).toEqual(DEFAULTS);
  });

  it("still reads a bare body that has no envelope keys", async () => {
    get.mockResolvedValue({ data: { projectName: "Bare" } });
    expect((await service.getProjectSettings("org_1")).name).toBe("Bare");
  });

  it("falls back to the legacy organization endpoint when the first read fails", async () => {
    get.mockRejectedValueOnce(new Error("404"));
    get.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          name: "Legacy Org",
          settings: {
            billingEmail: "b@x.co",
            phone: "123",
            taxId: "T1",
            address: "1 Main",
            timezone: "Asia/Tokyo",
            revealContactEmails: false,
          },
          metadata: {
            project: {
              tokenTicker: "LEG",
              primaryChains: ["base", ""],
              contractAddresses: [
                { chain: "base", address: "0xabc", name: "Mint" },
                { address: "0xnochain" },
              ],
              treasury: [{ address: "0xtre" }],
              deployerWallets: [{ walletAddress: "0xdep", label: "Dep" }],
            },
          },
        },
      },
    });
    const settings = await service.getProjectSettings("org_1");
    expect(get).toHaveBeenNthCalledWith(1, "/organization/project-settings", {
      headers: HEADERS,
    });
    expect(get).toHaveBeenNthCalledWith(2, "/organization", {
      headers: HEADERS,
    });
    expect(settings).toEqual({
      name: "Legacy Org",
      email: "b@x.co",
      phone: "123",
      taxId: "T1",
      address: "1 Main",
      timezone: "Asia/Tokyo",
      tokenTicker: "LEG",
      primaryChains: ["base"],
      contractAddresses: [{ chain: "base", address: "0xabc", label: "Mint" }],
      treasuryWallets: [{ address: "0xtre" }],
      teamWallets: [{ address: "0xdep", label: "Dep" }],
      revealContactEmails: false,
    });
  });

  it("reads the protocol metadata and the project name from the legacy shape", async () => {
    get.mockRejectedValueOnce(new Error("404"));
    get.mockResolvedValueOnce({
      data: {
        data: {
          metadata: {
            protocol: { projectName: "Proto", tokenTicker: "PRO" },
          },
        },
      },
    });
    const settings = await service.getProjectSettings("org_1");
    expect(settings).toMatchObject({
      name: "Proto",
      tokenTicker: "PRO",
      timezone: "UTC",
      revealContactEmails: true,
    });
  });

  it("returns legacy defaults for an empty legacy body", async () => {
    get.mockRejectedValueOnce(new Error("404"));
    get.mockResolvedValueOnce({ data: undefined });
    expect(await service.getProjectSettings("org_1")).toEqual(DEFAULTS);
  });

  it("throws the first error's backend message when both reads fail", async () => {
    get.mockRejectedValueOnce(httpError({ error: { message: "No access" } }));
    get.mockRejectedValueOnce(new Error("legacy down"));
    await expect(service.getProjectSettings("org_1")).rejects.toThrow(
      "No access"
    );
  });

  it("throws the first error's transport message, then the default", async () => {
    get.mockRejectedValueOnce(new Error("first"));
    get.mockRejectedValueOnce(new Error("second"));
    await expect(service.getProjectSettings("org_1")).rejects.toThrow("first");
    get.mockRejectedValueOnce(httpError(undefined, ""));
    get.mockRejectedValueOnce(new Error("second"));
    await expect(service.getProjectSettings("org_1")).rejects.toThrow(
      "Failed to load project settings"
    );
  });
});

describe("project settings service: saveProjectSettings", () => {
  it("puts the sanitized payload with the org header", async () => {
    put.mockResolvedValue({ data: { data: {} } });
    await service.saveProjectSettings(
      form({
        name: " Acme ",
        email: "",
        timezone: "UTC",
        primaryChains: [" base ", ""],
        contractAddresses: [{ chain: "base", address: " 0xabc ", feeBps: 30 }],
      }),
      "org_1"
    );
    expect(put).toHaveBeenCalledWith(
      "/organization/project-settings",
      {
        primaryChains: ["base"],
        contractAddresses: [{ chain: "base", address: "0xabc", feeBps: 30 }],
        projectName: "Acme",
        timezone: "UTC",
      },
      { headers: HEADERS }
    );
  });

  it("merges the saved response over the submitted values", async () => {
    put.mockResolvedValue({
      data: {
        success: true,
        data: {
          projectName: "Server Name",
          billingEmail: "srv@x.co",
          tokenTicker: "SRV",
        },
      },
    });
    const saved = await service.saveProjectSettings(
      form({ name: "Mine", phone: "555", tokenTicker: "MINE" }),
      "org_1"
    );
    expect(saved).toMatchObject({
      name: "Server Name",
      email: "srv@x.co",
      tokenTicker: "SRV",
      // The response has no phone, so normalize returns "" and wins.
      phone: "",
    });
  });

  it("keeps the submitted name and email when the response leaves them blank", async () => {
    put.mockResolvedValue({ data: { data: {} } });
    const saved = await service.saveProjectSettings(
      form({ name: " Mine ", email: " me@x.co " }),
      "org_1"
    );
    expect(saved.name).toBe("Mine");
    expect(saved.email).toBe("me@x.co");
  });

  it("wraps a failure with the backend message and keeps the cause", async () => {
    const cause = httpError({
      error: { code: "UNSUPPORTED_CHAINS", unsupportedChains: ["foo", "bar"] },
    });
    put.mockRejectedValue(cause);
    const error = await service
      .saveProjectSettings(form(), "org_1")
      .catch((e) => e);
    expect(error.message).toBe("Unsupported chains: foo, bar");
    expect(error.cause).toBe(cause);
  });

  it("joins validation message arrays and prefers the nested error", async () => {
    put.mockRejectedValue(httpError({ message: ["a is bad", "b is bad"] }));
    await expect(service.saveProjectSettings(form(), "o")).rejects.toThrow(
      "a is bad; b is bad"
    );
    put.mockRejectedValue(
      httpError({ error: { message: "Nested" }, message: "Top" })
    );
    await expect(service.saveProjectSettings(form(), "o")).rejects.toThrow(
      "Nested"
    );
    put.mockRejectedValue(httpError({ message: "Top" }));
    await expect(service.saveProjectSettings(form(), "o")).rejects.toThrow(
      "Top"
    );
  });

  it("falls back to a string body, the transport message, then the default", async () => {
    put.mockRejectedValue(httpError("plain text"));
    await expect(service.saveProjectSettings(form(), "o")).rejects.toThrow(
      "plain text"
    );
    put.mockRejectedValue(httpError(undefined, "Transport"));
    await expect(service.saveProjectSettings(form(), "o")).rejects.toThrow(
      "Transport"
    );
    put.mockRejectedValue(httpError(undefined, ""));
    await expect(service.saveProjectSettings(form(), "o")).rejects.toThrow(
      "Failed to update project settings"
    );
  });
});

describe("project settings service: setRevealContactEmails", () => {
  it("puts only the flag and returns the normalized settings", async () => {
    put.mockResolvedValue({
      data: {
        success: true,
        data: { projectName: "Acme", revealContactEmails: false },
      },
    });
    const settings = await service.setRevealContactEmails(false, "org_1");
    expect(put).toHaveBeenCalledWith(
      "/organization/project-settings",
      { revealContactEmails: false },
      { headers: HEADERS }
    );
    expect(settings.name).toBe("Acme");
    expect(settings.revealContactEmails).toBe(false);
  });

  it("defaults to revealing when the response is empty", async () => {
    put.mockResolvedValue({ data: undefined });
    expect(await service.setRevealContactEmails(true, "org_1")).toEqual(
      DEFAULTS
    );
  });

  it("rejects with the backend message and keeps the cause", async () => {
    const cause = httpError({ message: "No" });
    put.mockRejectedValue(cause);
    const error = await service
      .setRevealContactEmails(true, "org_1")
      .catch((e) => e);
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe("No");
    expect(error.cause).toBe(cause);
  });
});

describe("normalizeProjectSettings: shapes", () => {
  it("reads the contracts and network aliases and requires a chain on contracts", () => {
    const settings = normalizeProjectSettings({
      data: {
        contracts: [
          { network: "base", contractAddress: "0xaaa", name: "Mint" },
          { address: "0xnochain" },
        ],
        treasury: [{ address: "0xtre" }],
        deployerWallets: [{ walletAddress: "0xdep" }],
      },
    });
    expect(settings.contractAddresses).toEqual([
      { chain: "base", address: "0xaaa", label: "Mint" },
    ]);
    expect(settings.treasuryWallets).toEqual([{ address: "0xtre" }]);
    expect(settings.teamWallets).toEqual([{ address: "0xdep" }]);
  });

  it("drops an out-of-range fee rate on read", () => {
    const settings = normalizeProjectSettings({
      contractAddresses: [
        { chain: "base", address: "0x1", feeBps: 10_001 },
        { chain: "base", address: "0x2", feeBps: 1.5 },
        { chain: "base", address: "0x3", feeBps: 0 },
      ],
    });
    expect(settings.contractAddresses).toEqual([
      { chain: "base", address: "0x1" },
      { chain: "base", address: "0x2" },
      { chain: "base", address: "0x3", feeBps: 0 },
    ]);
  });

  it("opts out of revealing emails only on an explicit false", () => {
    expect(
      normalizeProjectSettings({ revealContactEmails: false })
        .revealContactEmails
    ).toBe(false);
    expect(
      normalizeProjectSettings({ revealContactEmails: 0 }).revealContactEmails
    ).toBe(true);
  });

  it("returns a fresh defaults object for non-object input", () => {
    const a = normalizeProjectSettings(null);
    const b = normalizeProjectSettings(null);
    expect(a).toEqual(DEFAULTS);
    expect(a).not.toBe(b);
    expect(normalizeProjectSettings([])).toEqual(DEFAULTS);
  });
});

describe("toSavePayload: optional fields", () => {
  it("always sends the arrays and omits empty scalars", () => {
    expect(toSavePayload(form())).toEqual({
      primaryChains: [],
      contractAddresses: [],
      // timezone "UTC" is non-empty so it is sent
      timezone: "UTC",
    });
  });

  it("sends every non-empty scalar trimmed and never the wallet lists", () => {
    const payload = toSavePayload(
      form({
        name: " N ",
        email: " e@x.co ",
        phone: " 1 ",
        taxId: " T ",
        address: " A ",
        timezone: " Z ",
        tokenTicker: " TK ",
        treasuryWallets: [{ address: "0xt" }],
        teamWallets: [{ address: "0xd" }],
      })
    );
    expect(payload).toEqual({
      primaryChains: [],
      contractAddresses: [],
      projectName: "N",
      billingEmail: "e@x.co",
      tokenTicker: "TK",
      phone: "1",
      taxId: "T",
      timezone: "Z",
      address: "A",
    });
  });

  it("drops contract rows with no address or no chain", () => {
    const payload = toSavePayload(
      form({
        contractAddresses: [
          { chain: "base", address: "" },
          { address: "0xnochain" },
          { chain: "base", address: "0xok", label: " L ", icon: " " },
        ],
      })
    );
    expect(payload.contractAddresses).toEqual([
      { chain: "base", address: "0xok", label: "L" },
    ]);
  });
});

describe("project settings keys, selectors and queries", () => {
  it("builds hierarchical keys", () => {
    expect(projectSettingsKeys.all).toEqual(["project-settings"]);
    expect(projectSettingsKeys.detail("org_1")).toEqual([
      "project-settings",
      "detail",
      "org_1",
    ]);
    expect(projectSettingsKeys.detail(null)).toEqual([
      "project-settings",
      "detail",
      null,
    ]);
    expect(projectSettingsKeys.supportedChains("org_1")).toEqual([
      "project-settings",
      "supported-chains",
      "org_1",
    ]);
  });

  it("derives hasContracts and revealContactEmails with select helpers", () => {
    expect(projectSettingsSelectors.hasContracts(form())).toBe(false);
    expect(
      projectSettingsSelectors.hasContracts(
        form({ contractAddresses: [{ address: "0x1", chain: "base" }] })
      )
    ).toBe(true);
    expect(projectSettingsSelectors.revealContactEmails(form())).toBe(true);
    const unset = form();
    delete unset.revealContactEmails;
    expect(projectSettingsSelectors.revealContactEmails(unset)).toBe(true);
    expect(
      projectSettingsSelectors.revealContactEmails(
        form({ revealContactEmails: false })
      )
    ).toBe(false);
  });

  it("builds the detail query with no retry and a fetcher for that org", async () => {
    const options = projectSettingsQueries.detail("org_1");
    expect(options.queryKey).toEqual(["project-settings", "detail", "org_1"]);
    expect(options.retry).toBe(false);
    get.mockResolvedValue({ data: { data: { projectName: "Acme" } } });
    const settings = await (
      options.queryFn as unknown as () => Promise<ProjectSettingsFormData>
    )();
    expect(settings.name).toBe("Acme");
    expect(get).toHaveBeenCalledWith("/organization/project-settings", {
      headers: HEADERS,
    });
  });

  it("builds the supported-chains query with a 30 minute stale time", async () => {
    const options = projectSettingsQueries.supportedChains("org_1");
    expect(options.queryKey).toEqual([
      "project-settings",
      "supported-chains",
      "org_1",
    ]);
    expect(options.retry).toBe(false);
    expect(options.staleTime).toBe(30 * 60 * 1000);
    get.mockResolvedValue({ data: { data: [{ slug: "base" }] } });
    const chains = await (
      options.queryFn as unknown as () => Promise<Array<{ slug: string }>>
    )();
    expect(chains.map((c) => c.slug)).toEqual(["base"]);
    expect(get).toHaveBeenCalledWith(
      "/organization/project-settings/supported-chains",
      { headers: HEADERS }
    );
  });

  it("resolves the org from the cookie when none is given, else null", () => {
    expect(projectSettingsQueries.detail().queryKey[2]).toBeNull();
    expect(projectSettingsQueries.supportedChains(null).queryKey[2]).toBeNull();
    document.cookie = "onchain.selectedOrgId=cookie_org; path=/";
    expect(projectSettingsQueries.detail().queryKey[2]).toBe("cookie_org");
    expect(projectSettingsQueries.supportedChains(null).queryKey[2]).toBe(
      "cookie_org"
    );
    expect(projectSettingsQueries.detail("explicit").queryKey[2]).toBe(
      "explicit"
    );
  });
});
