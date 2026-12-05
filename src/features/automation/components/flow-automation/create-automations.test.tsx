import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CreateAutomation } from "./create-automations";
import type { BuilderBar as BuilderBarComponent } from "./flow-canvas/builder-bar";
import type { FlowCanvasProps } from "./flow-canvas/flow-canvas";

/**
 * Render-count regression for the builder page. Typing in a step's text field
 * writes the step's data, so the canvas (which draws that data on its cards)
 * re-renders once per keystroke and no more. The counters sit on the two
 * big siblings: the canvas and the top bar.
 */
const counts = vi.hoisted(() => ({ canvas: 0, bar: 0 }));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
    message: vi.fn(),
  },
}));

vi.mock("next/navigation", () => ({
  useParams: () => ({ id: "new-id" }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/automations/new-id",
  useSearchParams: () => new URLSearchParams(""),
}));

vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({ organizationId: null }),
}));

vi.mock("@/automation/automation.service", async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  const empty = () => Promise.resolve([]);
  return {
    ...actual,
    automationService: {
      listTriggerTypes: empty,
      listActionTypes: empty,
      listBuilderEmailTemplates: empty,
      getBuilderProjectContracts: () => Promise.resolve({ contracts: [] }),
      getOnchainCatalog: () =>
        Promise.resolve({ chains: [], definitions: [], chainFamilies: [] }),
      getEventsCatalog: empty,
      getTriggerSchema: () => Promise.resolve({}),
      getActionSchema: () => Promise.resolve({}),
    },
  };
});

vi.mock("@/campaigns", () => ({
  campaignsService: { listCampaigns: () => Promise.resolve([]) },
}));

vi.mock("@/audience", () => ({
  audienceKeys: { all: ["audience"] },
  audienceService: {},
  audienceQueries: {
    segments: () => ({
      queryKey: ["audience", "segments"],
      queryFn: () => Promise.resolve([]),
    }),
    tags: () => ({
      queryKey: ["audience", "tags"],
      queryFn: () => Promise.resolve([]),
    }),
  },
}));

vi.mock("@/forms", () => ({
  useFormsList: () => ({ data: [], isLoading: false }),
}));

vi.mock("@/settings", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  projectSettingsQueries: {
    detail: () => ({
      queryKey: ["settings", "project"],
      queryFn: () => Promise.resolve({ contractAddresses: [] }),
    }),
  },
  senderIdentitiesQueries: {
    list: () => ({
      queryKey: ["settings", "senders"],
      queryFn: () => Promise.resolve([]),
    }),
  },
  senderIdentitiesSelectors: { verified: (rows: unknown[]) => rows },
}));

vi.mock("@/settings/client", () => ({ ContractAddressNudge: () => null }));

vi.mock("@/presend", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  EMAIL_SAVE_BLOCKED_REASON: "blocked",
  isPresendStopped: () => false,
  requestErrorMessage: (_e: unknown, fallback: string) => fallback,
  useEmailSaveBlock: () => null,
  usePresendGate: () => ({ run: vi.fn(), dialogProps: {} }),
}));

vi.mock("@/presend/client", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  EmailSaveBlockedBanner: () => null,
  PresendDialog: () => null,
}));

vi.mock("@/utils/email-design-channel", () => ({
  subscribeEmailDesignSaved: () => () => undefined,
}));

vi.mock("./flow-settings-panel", () => ({ FlowSettingsPanel: () => null }));

vi.mock("./stats/automation-stats-tab", () => ({
  AutomationStatsTab: () => null,
}));

vi.mock("./flow-canvas/flow-canvas", () => ({
  FlowCanvas: (props: FlowCanvasProps) => {
    counts.canvas += 1;
    const [root] = props.tree.roots;
    return (
      <div>
        <button
          type="button"
          onClick={() => props.onAddTrigger("segment_entered")}
        >
          add trigger
        </button>
        <button
          type="button"
          onClick={() =>
            props.onInsert(
              [{ source: root, handle: null, target: null, edgeId: null }],
              "send_inapp"
            )
          }
        >
          add push step
        </button>
      </div>
    );
  },
}));

vi.mock("./flow-canvas/builder-bar", async (importOriginal) => {
  const actual = await importOriginal<{
    BuilderBar: typeof BuilderBarComponent;
  }>();
  return {
    ...actual,
    BuilderBar: (props: ComponentProps<typeof BuilderBarComponent>) => {
      counts.bar += 1;
      return <actual.BuilderBar {...props} />;
    },
  };
});

const TYPED_CHARS = 10;

describe("CreateAutomation render counts", () => {
  beforeEach(() => {
    counts.canvas = 0;
    counts.bar = 0;
  });

  it("re-renders the canvas once per keystroke, not more", async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={client}>
        <NuqsTestingAdapter>
          <CreateAutomation />
        </NuqsTestingAdapter>
      </QueryClientProvider>
    );

    await act(async () => {
      fireEvent.click(await screen.findByText("add trigger"));
    });
    await act(async () => {
      fireEvent.click(screen.getByText("add push step"));
    });
    const title = await screen.findByLabelText("Title");
    await act(async () => {});

    const before = { ...counts };
    for (let i = 1; i <= TYPED_CHARS; i += 1) {
      fireEvent.change(title, { target: { value: "x".repeat(i) } });
    }
    const typing = {
      canvas: counts.canvas - before.canvas,
      bar: counts.bar - before.bar,
    };
    process.stdout.write(
      `[render-count] builder typing ${TYPED_CHARS} chars: canvas=${typing.canvas} bar=${typing.bar}\n`
    );

    expect((title as HTMLInputElement).value).toBe("x".repeat(TYPED_CHARS));
    expect(typing.canvas).toBeLessThanOrEqual(TYPED_CHARS);
    // The bar is memoized with stable handlers: typing changes none of its
    // values, except the issue count once (the empty title stops being an
    // issue on the first keystroke). It was 10 before memoization.
    expect(typing.bar).toBeLessThanOrEqual(1);
  });
});
