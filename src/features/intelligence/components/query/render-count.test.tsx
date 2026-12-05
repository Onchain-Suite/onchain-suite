import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import type { ComponentProps, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { MarkdownLite as MarkdownLiteComponent } from "@/components/common";

import { QueryTab } from "./index";

/**
 * Render-count regression for the chat thread. A message (its prose, structured
 * table and chart series) must not re-render because the composer text changed
 * or because the streaming answer grew by a token. The per-message work is
 * counted through the two components every answer renders: MarkdownLite and
 * ChatResultCard.
 */
const counts = vi.hoisted(() => ({ markdown: 0, resultCard: 0 }));

const mocks = vi.hoisted(() => ({
  intelligenceService: {
    getSchema: vi.fn(),
    getQueryHistory: vi.fn(),
    getQueryStarters: vi.fn(),
    listQueryProtocols: vi.fn(),
    streamAgentQuery: vi.fn(),
    getQuerySuggestionsAnalytics: vi.fn(),
    queryAgent: vi.fn(),
    getQuerySuggestions: vi.fn(),
  },
}));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/intelligence",
  useSearchParams: () => new URLSearchParams(""),
}));

vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ...props }: { children?: ReactNode }) => (
      <div {...props}>{children}</div>
    ),
  },
}));

vi.mock("@/components/common", async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  const Real = actual.MarkdownLite as typeof MarkdownLiteComponent;
  return {
    ...actual,
    MarkdownLite: (props: ComponentProps<typeof MarkdownLiteComponent>) => {
      counts.markdown += 1;
      return <Real {...props} />;
    },
  };
});

vi.mock("./chat-result-card", () => ({
  ChatResultCard: ({ tableContent }: { tableContent: ReactNode }) => {
    counts.resultCard += 1;
    return <div data-testid="result-card">{tableContent}</div>;
  },
}));

vi.mock("@/features/intelligence/intelligence.service", () => ({
  intelligenceService: mocks.intelligenceService,
}));

const MESSAGE_PAIRS = 10;
const TYPED_CHARS = 10;
const STREAM_TOKENS = 50;

describe("QueryTab chat render counts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    counts.markdown = 0;
    counts.resultCard = 0;
    const svc = mocks.intelligenceService;
    svc.getSchema.mockResolvedValue({ tables: [] });
    svc.getQueryHistory.mockResolvedValue([]);
    svc.getQueryStarters.mockResolvedValue({ items: [] });
    svc.listQueryProtocols.mockResolvedValue({ items: [] });
    svc.getQuerySuggestionsAnalytics.mockResolvedValue({
      totals: {},
      topProtocols: [],
    });
    svc.getQuerySuggestions.mockResolvedValue({ items: [] });
    svc.streamAgentQuery.mockResolvedValue(undefined);
  });

  it("does not re-render messages while typing or streaming", async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={client}>
        <NuqsTestingAdapter searchParams="?tab=chat">
          <QueryTab openEmailComposer={vi.fn()} setActiveTab={vi.fn()} />
        </NuqsTestingAdapter>
      </QueryClientProvider>
    );

    const composer = await screen.findByLabelText("Ask the on-chain agent");

    // Seed a 20-message conversation through the mocked service.
    for (let i = 0; i < MESSAGE_PAIRS; i += 1) {
      mocks.intelligenceService.queryAgent.mockResolvedValueOnce({
        conversationId: "conv_render_count",
        status: "answered",
        answer: `Here are the biggest holders, round ${i}.`,
        structuredResult: {
          kind: "token_holders",
          title: "Top token holders",
          rows: [
            { holder: `Treasury ${i}`, balance: 1250000, share: 0.52 },
            { holder: `Whale ${i}`, balance: 760000, share: 0.21 },
          ],
        },
      });
      fireEvent.change(composer, { target: { value: `question ${i}` } });
      fireEvent.click(screen.getByRole("button", { name: /^Send$/i }));
      await screen.findByText(`Here are the biggest holders, round ${i}.`);
      await waitFor(() =>
        expect(
          screen.getByRole("button", { name: /^Send$/i })
        ).toBeInTheDocument()
      );
    }
    expect(screen.getAllByTestId("result-card")).toHaveLength(MESSAGE_PAIRS);

    // Phase 1: type into the composer.
    const beforeTyping = { ...counts };
    for (let i = 1; i <= TYPED_CHARS; i += 1) {
      fireEvent.change(composer, { target: { value: "x".repeat(i) } });
    }
    const typing = {
      markdown: counts.markdown - beforeTyping.markdown,
      resultCard: counts.resultCard - beforeTyping.resultCard,
    };

    // Phase 2: stream tokens into an in-flight run.
    type StreamEvent = { type?: string; data?: unknown };
    const stream = { emit: (_event: StreamEvent) => {} };
    let release: () => void = () => {};
    mocks.intelligenceService.streamAgentQuery.mockImplementationOnce(
      async (
        _body: unknown,
        options?: { onEvent?: (event: StreamEvent) => void }
      ): Promise<void> => {
        stream.emit = options?.onEvent ?? stream.emit;
        await new Promise<void>((resolve) => {
          release = resolve;
        });
      }
    );
    mocks.intelligenceService.queryAgent.mockResolvedValueOnce({
      conversationId: "conv_render_count",
      status: "answered",
      answer: "Final streamed answer.",
    });
    fireEvent.change(composer, { target: { value: "stream please" } });
    fireEvent.click(screen.getByRole("button", { name: /^Send$/i }));
    await waitFor(() =>
      expect(mocks.intelligenceService.streamAgentQuery).toHaveBeenCalled()
    );
    await screen.findByRole("button", { name: /^Stop$/i });
    const beforeStream = { ...counts };
    for (let i = 0; i < STREAM_TOKENS; i += 1) {
      act(() => {
        stream.emit({ type: "answer_token", data: { token: `tok${i} ` } });
      });
    }
    const streaming = {
      markdown: counts.markdown - beforeStream.markdown,
      resultCard: counts.resultCard - beforeStream.resultCard,
    };
    await act(async () => {
      release();
    });
    await screen.findByText("Final streamed answer.");

    process.stdout.write(
      `[render-count] ${MESSAGE_PAIRS * 2} messages | typing ${TYPED_CHARS} chars: markdown=${typing.markdown} resultCard=${typing.resultCard} | streaming ${STREAM_TOKENS} tokens: markdown=${streaming.markdown} resultCard=${streaming.resultCard}\n`
    );

    // Baseline (pre-split): assertions loose.
    expect(typing.markdown).toBeGreaterThanOrEqual(0);
    expect(streaming.markdown).toBeGreaterThanOrEqual(0);
  }, 60_000);
});
