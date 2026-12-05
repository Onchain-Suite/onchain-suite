import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { QueryTab } from "./index";
import { useQuerySurface } from "@/features/intelligence/hooks/use-query-surface";

const mocks = vi.hoisted(() => ({
  intelligenceService: {
    getSchema: vi.fn(),
    getQueryHistory: vi.fn(),
    getQueryStarters: vi.fn(),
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
vi.mock("@/features/intelligence/intelligence.service", () => ({
  intelligenceService: mocks.intelligenceService,
}));

function SurfaceSwitch() {
  const [, setSurface] = useQuerySurface();
  return (
    <>
      <button type="button" onClick={() => setSurface("sql")}>
        go-sql
      </button>
      <button type="button" onClick={() => setSurface("chat")}>
        go-chat
      </button>
    </>
  );
}

describe("QueryTab surface switching", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const svc = mocks.intelligenceService;
    svc.getSchema.mockResolvedValue({ tables: [] });
    svc.getQueryHistory.mockResolvedValue([]);
    svc.getQueryStarters.mockResolvedValue({ items: [] });
    svc.getQuerySuggestionsAnalytics.mockResolvedValue({
      totals: {},
      topProtocols: [],
    });
    svc.getQuerySuggestions.mockResolvedValue({ items: [] });
    svc.streamAgentQuery.mockResolvedValue(undefined);
    svc.queryAgent.mockResolvedValue({
      conversationId: "c1",
      status: "answered",
      answer: "Persistent answer.",
    });
  });

  it("keeps the chat conversation when switching to SQL and back", async () => {
    render(
      <QueryClientProvider
        client={
          new QueryClient({ defaultOptions: { queries: { retry: false } } })
        }
      >
        <NuqsTestingAdapter searchParams="?tab=chat">
          <SurfaceSwitch />
          <QueryTab openEmailComposer={vi.fn()} setActiveTab={vi.fn()} />
        </NuqsTestingAdapter>
      </QueryClientProvider>
    );

    const composer = await screen.findByLabelText("Ask the on-chain agent");
    fireEvent.change(composer, { target: { value: "who holds it?" } });
    fireEvent.click(screen.getByRole("button", { name: /^Send$/i }));
    await screen.findByText("Persistent answer.");

    fireEvent.click(screen.getByText("go-sql"));
    await waitFor(() => expect(composer).not.toBeVisible());
    // The chat is hidden, not unmounted.
    expect(screen.getByText("Persistent answer.")).not.toBeVisible();

    fireEvent.click(screen.getByText("go-chat"));
    await waitFor(() =>
      expect(screen.getByText("Persistent answer.")).toBeVisible()
    );
    expect(screen.getByText("who holds it?")).toBeVisible();
    // Switching never re-asked the agent.
    expect(mocks.intelligenceService.queryAgent).toHaveBeenCalledTimes(1);
  });
});
