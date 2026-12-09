/**
 * Rugged smoke suite: every main dashboard surface and every Settings tab must
 * mount and render its real component tree without throwing. We render each
 * surface's REAL top-level feature component (never a stub of the component
 * under test) inside a QueryClientProvider and assert a stable heading paints.
 *
 * All `vi.mock` calls are hoisted, so the file-top mocks below apply to every
 * test. They give each surface a safe, empty world:
 *   - next/navigation: inert router + empty search params
 *   - @/lib/api-client: every method resolves an empty `{ success, data: {} }`
 *     envelope, so every typed service returns empty data instead of throwing
 *   - @/lib/utils: real module except getSelectedOrganizationId, forced to a
 *     stable org so org-gated pages proceed past their "no org" bail
 *   - next/image, next/link, sonner: light presentational stubs
 *
 * Two heavy leaves are stubbed (documented at their mock) because they open
 * real transports jsdom cannot service:
 *   - socket.io-client (Inbox realtime socket)
 * The Settings owner-role hook is mocked so every tab is reachable.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import type React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// --- Real feature components under test ------------------------------------
import { CommandPaletteProvider } from "@/components/common/command-palette";

// --- Settings tabs ---------------------------------------------------------
// Settings hides owner-only tabs (Billing) when the role hook says the caller
// is not an OWNER. Force OWNER so every tab is reachable and clickable.
import { useMyOrgRole } from "@/hooks/client/use-my-org-role";
import type * as LibUtils from "@/lib/utils";

import { AnalyticsDashboard } from "@/analytics/pages/analytics-dashboard";
import { AudiencePages } from "@/audience/pages";
import { AutomationsPage } from "@/automation/pages";
import { CampaignsListsView } from "@/campaigns/pages";
import { MainDashboard } from "@/dashboard/page";
import { FormsPage } from "@/forms/pages";
import { InboxPages } from "@/inbox/pages";
import IntelligencePage from "@/intelligence/components/intelligence.page";
import SettingsPage from "@/settings/pages/page";
import type { NextLinkMockProps } from "@/test/mocks/next-link";

// --- next/navigation: inert router, empty params ---------------------------
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/",
  useParams: () => ({}),
  redirect: vi.fn(),
  notFound: vi.fn(),
}));

// --- @/lib/api-client: safe empty envelope for every call ------------------
vi.mock("@/lib/api-client", () => {
  const emptyEnvelope = { data: { success: true, data: {} } };
  const resolve = vi.fn(async () => emptyEnvelope);
  return {
    apiClient: {
      request: resolve,
      get: resolve,
      post: resolve,
      put: resolve,
      patch: resolve,
      delete: resolve,
      interceptors: {
        request: { use: vi.fn() },
        response: { use: vi.fn() },
      },
    },
    API_BASE_URL: "/api/v1",
  };
});

// --- @/lib/utils: real module, only force a selected org -------------------
vi.mock("@/lib/utils", async (importOriginal) => {
  const actual = await importOriginal<typeof LibUtils>();
  return {
    ...actual,
    getSelectedOrganizationId: () => "org_test",
  };
});

// --- Presentational third-party stubs --------------------------------------
interface ImageStubProps {
  src: unknown;
  alt: unknown;
}

interface TabCase {
  nav: RegExp;
  content: RegExp;
}

vi.mock("next/image", () => ({
  default: ({ src, alt }: ImageStubProps) => (
    <div
      data-testid="next-image"
      data-src={String(src)}
      data-alt={String(alt)}
    />
  ),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: NextLinkMockProps) => (
    <a href={String(href)} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
    loading: vi.fn(),
    dismiss: vi.fn(),
  }),
  Toaster: () => null,
}));

// --- Heavy leaf: Inbox opens a real socket.io transport on mount -----------
// Stubbing the client keeps the Inbox page component itself real while giving
// its realtime effect a no-op socket instead of a live connection jsdom can't
// service.
vi.mock("socket.io-client", () => ({
  io: () => ({
    on: vi.fn(),
    off: vi.fn(),
    emit: vi.fn(),
    connect: vi.fn(),
    disconnect: vi.fn(),
    close: vi.fn(),
  }),
}));

function renderWithClient(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <NuqsTestingAdapter>{ui}</NuqsTestingAdapter>
    </QueryClientProvider>
  );
}

// 15s, not 5s: these smoke tests mount large real page trees, and under full
// parallel suite load (and a dev server competing for CPU) the first paint can
// take >5s, which flaked "renders every Settings tab" intermittently.
const HEADING_TIMEOUT = { timeout: 15000 } as const;

describe("dashboard surfaces smoke", () => {
  it("MainDashboard mounts", async () => {
    // The dashboard's CommandBar reads CommandPaletteContext, which the real
    // dashboard route provides higher in the tree; supply it here so the page
    // mounts with its real command bar rather than a stub.
    renderWithClient(
      <CommandPaletteProvider>
        <MainDashboard firstName="Test" />
      </CommandPaletteProvider>
    );
    // The greeting is on screen in every state (deciding, first-run, in use),
    // remounted as Home settles on one, so waitFor tolerates the hand-over.
    await waitFor(
      () =>
        expect(
          screen.getByText(/good (morning|afternoon|evening)/i)
        ).toBeInTheDocument(),
      HEADING_TIMEOUT
    );
  });

  it("CampaignsListsView mounts", async () => {
    renderWithClient(<CampaignsListsView />);
    expect(
      await screen.findByRole(
        "heading",
        { name: /campaigns/i },
        HEADING_TIMEOUT
      )
    ).toBeInTheDocument();
  });

  it("AudiencePages mounts", async () => {
    renderWithClient(<AudiencePages />);
    expect(
      await screen.findByRole("heading", { name: /audience/i }, HEADING_TIMEOUT)
    ).toBeInTheDocument();
  });

  it("FormsPage mounts", async () => {
    renderWithClient(<FormsPage />);
    expect(
      await screen.findByRole("heading", { name: /forms/i }, HEADING_TIMEOUT)
    ).toBeInTheDocument();
  });

  it("AutomationsPage mounts", async () => {
    renderWithClient(<AutomationsPage />);
    // The automations surface is labelled "Loops" in the 2.7 UI (route stays
    // /automations).
    expect(
      await screen.findByRole("heading", { name: /loops/i }, HEADING_TIMEOUT)
    ).toBeInTheDocument();
  });

  it("IntelligencePage mounts", async () => {
    renderWithClient(<IntelligencePage />);
    // The page swaps its heading when the workspace mode resolves (live to
    // empty), so assert on the live DOM rather than on the first match.
    await waitFor(
      () =>
        expect(
          screen.getByRole("heading", { name: /intelligence/i })
        ).toBeInTheDocument(),
      HEADING_TIMEOUT
    );
  });

  it("AnalyticsDashboard mounts", async () => {
    renderWithClient(<AnalyticsDashboard dash="overview" />);
    // The page swaps to its empty state once the workspace mode resolves, so
    // re-query rather than hold the first heading node.
    await waitFor(
      () =>
        expect(
          screen.getByRole("heading", { name: /analytics/i })
        ).toBeInTheDocument(),
      HEADING_TIMEOUT
    );
  });

  it("InboxPages mounts", async () => {
    renderWithClient(<InboxPages />);
    expect(
      await screen.findByRole("heading", { name: /inbox/i }, HEADING_TIMEOUT)
    ).toBeInTheDocument();
  });

  it("SettingsPage mounts", async () => {
    renderWithClient(<SettingsPage />);
    expect(
      await screen.findByRole("heading", { name: /settings/i }, HEADING_TIMEOUT)
    ).toBeInTheDocument();
  });
});

vi.mock("@/hooks/client/use-my-org-role", () => ({
  useMyOrgRole: vi.fn(() => ({ role: "OWNER", loading: false })),
}));

describe("settings tabs smoke", () => {
  beforeEach(() => {
    vi.mocked(useMyOrgRole).mockReturnValue({ role: "OWNER", loading: false });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  // Each entry: nav button label -> a stable string that only appears inside
  // that tab's own content (never a nav label), so a passing assertion proves
  // the tab's real component subtree mounted, not just that the nav re-rendered.
  const tabCases: TabCase[] = [
    { nav: /^profile$/i, content: /profile details/i },
    { nav: /^account$/i, content: /token ticker/i },
    { nav: /privacy/i, content: /zero-knowledge identity/i },
    { nav: /^billing$/i, content: /plan & usage/i },
    { nav: /rewards/i, content: /launch waitlist/i },
  ];

  it("renders every Settings tab's content region", async () => {
    renderWithClient(<SettingsPage />);

    // The Profile tab is active on first paint.
    const nav = await screen.findByRole(
      "navigation",
      { name: /settings sections/i },
      HEADING_TIMEOUT
    );

    for (const { nav: navLabel, content } of tabCases) {
      const button = within(nav).getByRole("button", { name: navLabel });
      fireEvent.click(button);
      // The clicked tab must become current and its content must mount.
      expect(button).toHaveAttribute("aria-current", "page");
      expect(
        await screen.findAllByText(content, undefined, HEADING_TIMEOUT)
      ).not.toHaveLength(0);
    }
    // This test mounts SettingsPage and clicks through every tab, so it needs
    // more than vitest's default 5s per-test budget under full suite load.
  }, 30000);
});
