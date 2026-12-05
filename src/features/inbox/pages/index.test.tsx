import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { StrictMode } from "react";
import { describe, expect, it, vi } from "vitest";

import { inboxService } from "../inbox.service";

import { InboxPages } from "./index";

vi.mock("../inbox.service", () => ({
  connectInboxSocket: vi.fn(() => ({
    on: vi.fn(),
    off: vi.fn(),
    disconnect: vi.fn(),
  })),
  inboxService: {
    listThreads: vi.fn(),
    getUnreadCount: vi.fn(),
    getThread: vi.fn(),
    markThreadRead: vi.fn(),
  },
}));
vi.mock("../components/email-list-panel", () => ({
  default: ({
    setSelectedThreadId,
  }: {
    setSelectedThreadId: (id: string) => void;
  }) => (
    <button type="button" onClick={() => setSelectedThreadId("t1")}>
      open thread
    </button>
  ),
}));
vi.mock("../components/conversation", () => ({ default: () => null }));
vi.mock("../components/floating-bulk", () => ({ default: () => null }));
vi.mock("@/shared/components/page/page-header", () => ({
  PageHeader: () => null,
}));

describe("InboxPages mark-read", () => {
  it("marks an unread thread read once per open, even under StrictMode", async () => {
    const thread = {
      id: "t1",
      unreadCount: 2,
      updatedAt: "2026-12-05T10:00:00.000Z",
    };
    vi.mocked(inboxService.listThreads).mockResolvedValue({
      items: [thread],
    } as never);
    vi.mocked(inboxService.getUnreadCount).mockResolvedValue({
      count: 2,
    } as never);
    vi.mocked(inboxService.getThread).mockResolvedValue(thread as never);
    // Never resolves, so the unread count never refreshes: the window where
    // the old effect kept re-POSTing on every re-render.
    vi.mocked(inboxService.markThreadRead).mockReturnValue(
      new Promise(() => {}) as never
    );

    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <StrictMode>
        <QueryClientProvider client={client}>
          <InboxPages />
        </QueryClientProvider>
      </StrictMode>
    );

    fireEvent.click(await screen.findByText("open thread"));
    await waitFor(() =>
      expect(inboxService.getThread).toHaveBeenCalledWith("t1")
    );
    await new Promise((r) => setTimeout(r, 50));

    expect(inboxService.markThreadRead).toHaveBeenCalledTimes(1);
  });
});
