import { beforeEach, describe, expect, it, vi } from "vitest";

import { audienceKeys } from "./audience.queries";
import { audiencePanelQueries } from "./audience-panels.queries";

const m = vi.hoisted(() => ({
  listProfiles: vi.fn(),
  getWalletOnchainSummary: vi.fn(),
  listSuppressions: vi.fn(),
  getSegment: vi.fn(),
  getProfileHealth: vi.fn(),
  getImportReport: vi.fn(),
  listImportPresets: vi.fn(),
  getSyncStatus: vi.fn(),
  getProfileConsent: vi.fn(),
  exportList: vi.fn(),
  preview: vi.fn(),
}));
vi.mock("@/lib/api-client", () => ({ apiClient: { request: vi.fn() } }));
vi.mock("@/lib/utils", () => ({ getSelectedOrganizationId: () => "org" }));
vi.mock("./audience-profiles.service", () => ({
  audienceProfilesService: {
    listProfiles: m.listProfiles,
    getWalletOnchainSummary: m.getWalletOnchainSummary,
  },
}));
vi.mock("./audience-suppressions.service", () => ({
  audienceSuppressionsService: { listSuppressions: m.listSuppressions },
}));
vi.mock("./audience-segments.service", () => ({
  audienceSegmentsService: { getSegment: m.getSegment },
}));
vi.mock("./audience-profile-insights.service", () => ({
  audienceProfileInsightsService: { getProfileHealth: m.getProfileHealth },
}));
vi.mock("./audience-imports.service", () => ({
  audienceImportsService: {
    getImportReport: m.getImportReport,
    listImportPresets: m.listImportPresets,
  },
}));
vi.mock("./audience-sync.service", () => ({
  audienceSyncService: { getSyncStatus: m.getSyncStatus },
}));
vi.mock("./consent.service", () => ({
  consentService: { getProfileConsent: m.getProfileConsent },
}));
vi.mock("./export-requests.service", () => ({
  exportRequestsService: { list: m.exportList },
}));
vi.mock("./segment-rules.service", () => {
  class SegmentRulesError extends Error {
    info: { status: number };
    constructor(status: number) {
      super("x");
      this.info = { status };
    }
  }
  return {
    SegmentRulesError,
    segmentRulesService: { preview: m.preview },
  };
});
vi.mock("./audience-tags.service", () => ({ audienceTagsService: {} }));
vi.mock("./contact-fields.service", () => ({ contactFieldsService: {} }));

// The queryFn context is not used beyond `signal`.
const run = (opts: { queryFn?: unknown }, signal?: AbortSignal) =>
  (opts.queryFn as (c: unknown) => Promise<unknown>)({ signal });

beforeEach(() => {
  for (const fn of Object.values(m)) fn.mockReset();
});

describe("audience key shapes", () => {
  it("match the literals they replaced", () => {
    expect(audienceKeys.profilesAll()).toEqual(["audience", "profiles"]);
    const p = { page: 1, limit: 25, sortDir: null };
    expect(audienceKeys.profilesPage(p)).toEqual(["audience", "profiles", p]);
    expect(audienceKeys.overviewAll()).toEqual(["audience", "overview"]);
    expect(audienceKeys.segmentsAll()).toEqual(["audience", "segments"]);
    expect(audienceKeys.campaignContacts("ab")).toEqual([
      "audience",
      "profiles",
      "campaign-contacts",
      "ab",
    ]);
    expect(audienceKeys.profilesCount()).toEqual([
      "audience",
      "profiles",
      "count",
    ]);
    expect(audienceKeys.campaignReachableCount()).toEqual([
      "audience",
      "campaign-reachable-count",
    ]);
    expect(audienceKeys.tagsAll()).toEqual(["audience", "tags"]);
    expect(audienceKeys.syncAll()).toEqual(["audience", "sync"]);
    expect(audienceKeys.syncJob("j")).toEqual(["audience", "sync", "j"]);
    expect(audienceKeys.walletOnchainSummary("0xa")).toEqual([
      "audience",
      "wallet-onchain-summary",
      "one",
      "0xa",
    ]);
    expect(audienceKeys.suppressions({ page: 2, limit: 50 })).toEqual([
      "audience",
      "suppressions",
      { page: 2, limit: 50 },
    ]);
    expect(audienceKeys.segmentMembers("s", 3)).toEqual([
      "audience",
      "segment-members",
      "s",
      3,
    ]);
    expect(audienceKeys.addContacts("q")).toEqual([
      "audience",
      "add-contacts",
      "q",
    ]);
    expect(audienceKeys.profileHealth("p")).toEqual([
      "audience",
      "profile-health",
      "p",
    ]);
    expect(audienceKeys.profileConsent("p")).toEqual([
      "audience",
      "profile-consent",
      "p",
    ]);
    expect(audienceKeys.importReport("j")).toEqual([
      "audience",
      "import-report",
      "j",
    ]);
    expect(audienceKeys.importPresets()).toEqual([
      "audience",
      "imports",
      "presets",
    ]);
    expect(audienceKeys.exportRequests("pending")).toEqual([
      "audience",
      "export-requests",
      "pending",
    ]);
    expect(audienceKeys.segmentRulesPreview("{}")).toEqual([
      "audience",
      "segment-rules",
      "preview",
      "{}",
    ]);
    expect(audienceKeys.segmentRulesSupported()).toEqual([
      "audience",
      "segment-rules",
      "supported",
    ]);
  });

  it("keeps the existing keys on the same prefixes", () => {
    expect(audienceKeys.overview("o")).toEqual(["audience", "overview", "o"]);
    expect(audienceKeys.latestSync("o")).toEqual([
      "audience",
      "sync",
      "latest",
      "o",
    ]);
    expect(audienceKeys.segments("o", {})).toEqual([
      "audience",
      "segments",
      "list",
      "o",
      {},
    ]);
    expect(audienceKeys.tags("o")).toEqual(["audience", "tags", "o"]);
  });
});

describe("invalidation prefixes", () => {
  const startsWith = (key: readonly unknown[], prefix: readonly unknown[]) =>
    prefix.every((seg, i) => key[i] === seg);

  it("each prefix covers the keys its mutation must refresh", () => {
    expect(
      startsWith(
        audienceKeys.profilesPage({ page: 1, limit: 1, sortDir: "asc" }),
        audienceKeys.profilesAll()
      )
    ).toBe(true);
    expect(
      startsWith(audienceKeys.overview("o"), audienceKeys.overviewAll())
    ).toBe(true);
    expect(
      startsWith(audienceKeys.segments("o"), audienceKeys.segmentsAll())
    ).toBe(true);
    expect(startsWith(audienceKeys.tags("o"), audienceKeys.tagsAll())).toBe(
      true
    );
    expect(
      startsWith(audienceKeys.latestSync("o"), audienceKeys.syncAll())
    ).toBe(true);
    expect(startsWith(audienceKeys.syncJob("j"), audienceKeys.syncAll())).toBe(
      true
    );
    expect(
      startsWith(
        audienceKeys.segmentMembers("s", 2),
        audienceKeys.segmentMembersAll("s")
      )
    ).toBe(true);
    expect(
      startsWith(
        audienceKeys.segmentMembers("other", 2),
        audienceKeys.segmentMembersAll("s")
      )
    ).toBe(false);
    expect(
      startsWith(
        audienceKeys.suppressions({ page: 1, limit: 50 }),
        audienceKeys.suppressionsAll()
      )
    ).toBe(true);
    expect(
      startsWith(
        audienceKeys.exportRequests("all"),
        audienceKeys.exportRequestsAll()
      )
    ).toBe(true);
    // Everything sits under the audience root (delete-all, import done).
    expect(startsWith(audienceKeys.importPresets(), audienceKeys.all)).toBe(
      true
    );
  });
});

describe("audiencePanelQueries", () => {
  it("queryKey equals the factory key", () => {
    expect(audiencePanelQueries.suppressions(2).queryKey).toEqual(
      audienceKeys.suppressions({ page: 2, limit: 50 })
    );
    expect(audiencePanelQueries.segmentMembers("s", 1).queryKey).toEqual(
      audienceKeys.segmentMembers("s", 1)
    );
    expect(audiencePanelQueries.walletOnchainSummary("0xAbC").queryKey).toEqual(
      audienceKeys.walletOnchainSummary("0xabc")
    );
  });

  it("calls the right service with the right args", async () => {
    m.listSuppressions.mockResolvedValue("ok");
    await expect(run(audiencePanelQueries.suppressions(2))).resolves.toBe("ok");
    expect(m.listSuppressions).toHaveBeenCalledWith({ page: 2, limit: 50 });

    await run(audiencePanelQueries.segmentMembers("s", 3));
    expect(m.getSegment).toHaveBeenCalledWith("s", { page: 3, limit: 25 });

    await run(audiencePanelQueries.walletOnchainSummary("0xAbC"));
    expect(m.getWalletOnchainSummary).toHaveBeenCalledWith(["0xAbC"]);

    const ctl = new AbortController();
    await run(audiencePanelQueries.addContacts(""), ctl.signal);
    expect(m.listProfiles).toHaveBeenCalledWith(
      { q: undefined, limit: 25 },
      undefined,
      { signal: ctl.signal }
    );

    await run(audiencePanelQueries.segmentRulesPreview('{"a":1}'), ctl.signal);
    expect(m.preview).toHaveBeenCalledWith({ rules: { a: 1 } }, ctl.signal);

    await run(audiencePanelQueries.exportRequests("pending"));
    expect(m.exportList).toHaveBeenCalledWith("pending");
  });

  it("propagates a service rejection", async () => {
    m.getProfileHealth.mockRejectedValue(new Error("boom"));
    await expect(run(audiencePanelQueries.profileHealth("p"))).rejects.toThrow(
      "boom"
    );
    m.getImportReport.mockRejectedValue(new Error("nope"));
    await expect(run(audiencePanelQueries.importReport("j"))).rejects.toThrow(
      "nope"
    );
  });

  it("is disabled without its input", () => {
    expect(audiencePanelQueries.importReport(null).enabled).toBe(false);
    expect(audiencePanelQueries.importReport("j").enabled).toBe(true);
    expect(audiencePanelQueries.profileHealth("").enabled).toBe(false);
    expect(audiencePanelQueries.profileConsent("").enabled).toBe(false);
    expect(audiencePanelQueries.walletOnchainSummary("").enabled).toBe(false);
    expect(audiencePanelQueries.syncJob(null).enabled).toBe(false);
  });

  it("segmentRulesSupported reads a 404 as unsupported, other errors as supported", async () => {
    const { SegmentRulesError } = await import("./segment-rules.service");
    const RulesErr = SegmentRulesError as unknown as new (
      status: number
    ) => Error;
    const opts = audiencePanelQueries.segmentRulesSupported();
    m.preview.mockRejectedValueOnce(new RulesErr(404));
    await expect(run(opts)).resolves.toBe(false);
    m.preview.mockRejectedValueOnce(new RulesErr(500));
    await expect(run(opts)).resolves.toBe(true);
    m.preview.mockResolvedValueOnce({});
    await expect(run(opts)).resolves.toBe(true);
  });

  it("syncJob stops polling once the job settles", () => {
    const opts = audiencePanelQueries.syncJob("j");
    const interval = opts.refetchInterval as (q: unknown) => unknown;
    expect(interval({ state: { data: { state: "completed" } } })).toBe(false);
    expect(interval({ state: { data: { state: "active" } } })).toBe(1500);
  });
});

describe("campaign audience-step reads", () => {
  it("options keys equal the factory keys and sit under the profiles prefix", () => {
    expect(audiencePanelQueries.campaignContacts("q", 50).queryKey).toEqual(
      audienceKeys.campaignContacts("q")
    );
    expect(audiencePanelQueries.profilesCount().queryKey).toEqual(
      audienceKeys.profilesCount()
    );
    expect(audiencePanelQueries.campaignReachableCount(500).queryKey).toEqual(
      audienceKeys.campaignReachableCount()
    );
    const prefix = audienceKeys.profilesAll();
    for (const key of [
      audienceKeys.campaignContacts("q"),
      audienceKeys.profilesCount(),
    ]) {
      expect(key.slice(0, prefix.length)).toEqual(prefix);
    }
  });

  it("campaignContacts sends q only when searching, and propagates rejection", async () => {
    m.listProfiles.mockResolvedValue({ data: [] });
    await run(audiencePanelQueries.campaignContacts("", 50));
    expect(m.listProfiles).toHaveBeenLastCalledWith({ page: 1, limit: 50 });
    await run(audiencePanelQueries.campaignContacts("ab", 50));
    expect(m.listProfiles).toHaveBeenLastCalledWith({
      page: 1,
      limit: 50,
      q: "ab",
    });
    m.listProfiles.mockRejectedValueOnce(new Error("down"));
    await expect(
      run(audiencePanelQueries.campaignContacts("ab", 50))
    ).rejects.toThrow("down");
  });

  it("profilesCount reads one row; reachable count asks for the sample includes", async () => {
    m.listProfiles.mockResolvedValue({ meta: { totalItems: 3 } });
    await run(audiencePanelQueries.profilesCount());
    expect(m.listProfiles).toHaveBeenLastCalledWith({ page: 1, limit: 1 });
    await run(audiencePanelQueries.campaignReachableCount(500));
    expect(m.listProfiles).toHaveBeenLastCalledWith({
      page: 1,
      limit: 500,
      include: "wallets,attributes,tags",
    });
    m.listProfiles.mockRejectedValueOnce(new Error("boom"));
    await expect(run(audiencePanelQueries.profilesCount())).rejects.toThrow(
      "boom"
    );
  });
});
