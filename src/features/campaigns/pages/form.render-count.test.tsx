import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentType } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CreateCampaignPage } from "./form";
import type * as CampaignsServiceModule from "@/campaigns/campaigns.service";

/**
 * Render-count regression for the wizard. Typing in the in-app notification's
 * title or body must re-render only the composer that owns those fields: not
 * the page shell, the step rail, the summary rail or the send guard. Each is
 * counted through a wrapper that keeps the real component's memo behaviour, so
 * the numbers are the real render counts.
 */
interface CountedMemo<P> {
  $$typeof?: symbol;
  type?: ComponentType<P>;
  compare?: ((a: P, b: P) => boolean) | null;
}

const { counts, counted } = await vi.hoisted(async () => {
  const { memo } = await import("react");
  const render = { page: 0, rail: 0, summary: 0, composer: 0 };

  /** Wrap `Real` so each render calls `onRender`, preserving `memo`. */
  function wrap<P extends object>(
    Real: ComponentType<P>,
    onRender: () => void
  ): ComponentType<P> {
    const maybeMemo = Real as unknown as CountedMemo<P>;
    const isMemo = maybeMemo.$$typeof === Symbol.for("react.memo");
    const Inner = (isMemo ? maybeMemo.type : Real) as ComponentType<P>;
    const Counted = (props: P) => {
      onRender();
      return (Inner as unknown as (p: P) => never)(props);
    };
    return isMemo ? memo(Counted, maybeMemo.compare ?? undefined) : Counted;
  }
  return { counts: render, counted: wrap };
});

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/campaigns/new",
  useSearchParams: () =>
    new URLSearchParams("campaign=camp_1&step=2&channel=in-app-push"),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

vi.mock("@/lib/auth-client", () => ({
  authClient: {
    useSession: () => ({
      data: {
        session: { activeOrganizationId: "org_1", userId: "user_1" },
        user: { id: "user_1", email: "me@example.com" },
      },
    }),
  },
}));

vi.mock("@/hooks/client/use-timezones", () => ({
  useActiveTimezone: () => ({ timezone: "UTC" }),
}));

vi.mock("@/layout/components/org-switcher-context", () => ({
  useOrgSwitcherContext: () => ({ activeOrg: { slug: "acme", name: "Acme" } }),
}));

vi.mock("@/campaigns/campaigns.service", async (importOriginal) => {
  const actual = await importOriginal<typeof CampaignsServiceModule>();
  return {
    ...actual,
    campaignsService: {
      ...actual.campaignsService,
      getCampaign: vi.fn().mockResolvedValue({}),
      getContent: vi.fn().mockResolvedValue({}),
      getAudience: vi.fn().mockResolvedValue({}),
      getTracking: vi.fn().mockResolvedValue({}),
      getSchedule: vi.fn().mockResolvedValue({}),
      autosaveCampaign: vi.fn().mockResolvedValue({}),
      createCampaign: vi.fn().mockResolvedValue({ id: "camp_1" }),
    },
  };
});

vi.mock("@/lib/api-client", () => ({
  apiClient: {
    get: vi.fn().mockResolvedValue({ data: [] }),
    post: vi.fn().mockResolvedValue({ data: {} }),
    put: vi.fn().mockResolvedValue({ data: {} }),
    request: vi.fn().mockResolvedValue({ data: [] }),
  },
}));

vi.mock(
  "@/campaigns/components/campaign-form/wizard-step-rail",
  async (orig) => {
    const actual = await orig<Record<string, ComponentType<object>>>();
    return {
      ...actual,
      WizardStepRail: counted(actual.WizardStepRail, () => {
        counts.rail += 1;
      }),
    };
  }
);

vi.mock("@/campaigns/components/campaign-form/wizard-summary", async (orig) => {
  const actual = await orig<Record<string, ComponentType<object>>>();
  return {
    ...actual,
    WizardSummary: counted(actual.WizardSummary, () => {
      counts.summary += 1;
    }),
  };
});

vi.mock(
  "@/campaigns/components/campaign-form/in-app-message-step",
  async (orig) => {
    const actual = await orig<Record<string, ComponentType<object>>>();
    return {
      ...actual,
      InAppMessageStep: counted(actual.InAppMessageStep, () => {
        counts.composer += 1;
      }),
    };
  }
);

// Rendered once per page render, in the page before the split and in the shell
// after it: the cleanest "did the page re-render" signal.
vi.mock("@/presend/client", async (orig) => {
  const actual = await orig<Record<string, ComponentType<object>>>();
  return {
    ...actual,
    PresendDialog: counted(actual.PresendDialog, () => {
      counts.page += 1;
    }),
  };
});

const TYPED_CHARS = 20;

function type(input: HTMLElement, text: string) {
  for (let i = 1; i <= text.length; i += 1) {
    const value = text.slice(0, i);
    act(() => {
      fireEvent.change(input, { target: { value } });
    });
  }
}

describe("create-campaign wizard render counts", () => {
  beforeEach(() => {
    counts.page = 0;
    counts.rail = 0;
    counts.summary = 0;
    counts.composer = 0;
  });

  it("does not re-render the shell while typing a notification title or body", async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={client}>
        <CreateCampaignPage />
      </QueryClientProvider>
    );

    const title = await screen.findByPlaceholderText("Your notification title");
    const body = await screen.findByPlaceholderText("Write your message…");
    // Let hydration and the first round of queries settle.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 100));
    });

    const before = { ...counts };
    type(title, "x".repeat(TYPED_CHARS));
    type(body, "y".repeat(TYPED_CHARS));
    const delta = {
      page: counts.page - before.page,
      rail: counts.rail - before.rail,
      summary: counts.summary - before.summary,
      composer: counts.composer - before.composer,
    };
    process.stderr.write(
      `[render-count] ${TYPED_CHARS * 2} keystrokes: ${JSON.stringify(delta)}\n`
    );

    // The composer shell no longer owns these fields (its leaves subscribe
    // with useWatch), so it must not re-render per keystroke either.
    expect(delta.composer).toBe(0);
    // Nothing else may.
    expect(delta.page).toBe(0);
    expect(delta.rail).toBe(0);
    expect(delta.summary).toBe(0);
  });
});
