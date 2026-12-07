import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { automationService } from "../automation.service";
import { AutomationsListView } from "./list";
import type { AutomationsMetricsResponse } from "@/automation/contracts";
import type { NextLinkMockProps } from "@/test/mocks/next-link";

const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: NextLinkMockProps) => (
    <a href={String(href)} {...rest}>
      {children}
    </a>
  ),
}));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("@/settings/client", () => ({
  ContractAddressNudge: () => <div data-testid="nudge" />,
}));
vi.mock("../components/automation-stats-view", () => ({
  AutomationStatsView: () => <div data-testid="stats-view" />,
}));
vi.mock("../automation.service", () => ({
  automationService: {
    listAutomations: vi.fn(),
    searchAutomations: vi.fn(),
    getMetrics: vi.fn(),
    deleteAutomation: vi.fn(),
    duplicateAutomation: vi.fn(),
  },
}));

const list = vi.mocked(automationService.listAutomations);
const search = vi.mocked(automationService.searchAutomations);
const metrics = vi.mocked(automationService.getMetrics);
const del = vi.mocked(automationService.deleteAutomation);
const dup = vi.mocked(automationService.duplicateAutomation);

const loop = (n: number, extra: Record<string, unknown> = {}) => ({
  id: `l${n}`,
  name: `Loop ${n}`,
  status: "active",
  entries: 5,
  conversions: 2,
  completionRate: 50,
  trigger: { type: "behavior", event: "List joined" },
  updatedAt: new Date().toISOString(),
  ...extra,
});
const loops = (from: number, count: number) =>
  Array.from({ length: count }, (_, i) => loop(from + i));

interface Totals {
  all?: number;
  active?: number;
  paused?: number;
  draft?: number;
}

/** Serves chip totals (limit 1 reads) and pages from one place. */
const serve = (
  pages: (q: Record<string, unknown>) => unknown,
  totals: Totals = { all: 3, active: 2, paused: 1, draft: 0 }
) => {
  list.mockImplementation((async (q: Record<string, unknown> = {}) => {
    if (q.limit === 1) {
      const key =
        q.tab === "drafts" ? "draft" : ((q.status as string) ?? "all");
      const total = totals[key as keyof Totals];
      if (total === undefined) throw new Error("count failed");
      return { items: [], meta: { totalItems: total } };
    }
    return pages(q);
  }) as never);
};

const METRICS = {
  active: 2,
  entries: 100,
  completed: 4,
  completionRate: 4,
  conversions: 12,
  revenue: null,
} as AutomationsMetricsResponse;

interface UrlUpdate {
  queryString: string;
  history: string | undefined;
}
const urlUpdates: UrlUpdate[] = [];
const lastUrl = () => urlUpdates.at(-1)?.queryString ?? "";

let client: QueryClient;
const renderPage = (searchParams = "") => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <NuqsTestingAdapter
        searchParams={searchParams}
        hasMemory
        onUrlUpdate={(e) =>
          urlUpdates.push({
            queryString: e.queryString,
            history: e.options.history,
          })
        }
      >
        <AutomationsListView />
      </NuqsTestingAdapter>
    </QueryClientProvider>
  );
};

const pageCalls = () =>
  list.mock.calls.filter((c) => (c[0] as { limit?: number })?.limit !== 1);

beforeEach(() => {
  urlUpdates.length = 0;
  router.push.mockReset();
  for (const m of [list, search, metrics, del, dup]) m.mockReset();
  vi.mocked(toast.error).mockReset();
  vi.mocked(toast.success).mockReset();
  metrics.mockResolvedValue(METRICS);
  serve(() => ({ items: loops(1, 3), meta: { totalItems: 3 } }));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("AutomationsListView loaded", () => {
  it("lists rows, the answer sentence and chip counts", async () => {
    renderPage();
    expect(await screen.findByText("Loop 1")).toBeTruthy();
    expect(screen.getByText("Loop 3")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Loops" })).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /New Loop/ }).getAttribute("href")
    ).toBe("/automations/new");
    expect(await screen.findByText("2 Loops are live")).toBeTruthy();
    const chips = screen.getByRole("radiogroup", {
      name: "Filter Loops by status",
    });
    await waitFor(() => {
      expect(
        within(chips).getByRole("radio", { name: /^All/ }).textContent
      ).toContain("3");
    });
    expect(
      within(chips).getByRole("radio", { name: /^Live/ }).textContent
    ).toContain("2");
    expect(
      within(chips).getByRole("radio", { name: /^Paused/ }).textContent
    ).toContain("1");
    expect(
      within(chips).getByRole("radio", { name: /^Draft/ }).textContent
    ).toContain("0");
  });

  it("asks the list endpoint for page 1 with 10 per page", async () => {
    renderPage();
    await screen.findByText("Loop 1");
    expect(list).toHaveBeenCalledWith({ page: 1, limit: 10 });
    expect(search).not.toHaveBeenCalled();
  });

  it("adds optInEmailsSent to entries and names the paused count", async () => {
    metrics.mockResolvedValue({ ...METRICS, entries: 100, optInEmailsSent: 7 });
    renderPage();
    expect(await screen.findByText(/107 people entered one/)).toBeTruthy();
    await waitFor(() =>
      expect(
        screen.getByText(/1 is paused, so nobody new hears from it\./)
      ).toBeTruthy()
    );
  });

  it("makes no paused claim when the paused total could not be read", async () => {
    serve(() => ({ items: loops(1, 3), meta: { totalItems: 3 } }), {
      all: 3,
      active: 2,
      draft: 0,
    });
    renderPage();
    await screen.findByText("2 Loops are live");
    expect(screen.queryByText(/paused, so nobody/)).toBeNull();
    const chips = screen.getByRole("radiogroup", {
      name: "Filter Loops by status",
    });
    const paused = within(chips).getByRole("radio", { name: /^Paused/ });
    expect(within(paused).getByText("No data")).toBeTruthy();
  });

  it("falls back to the plain sentence when metrics fail", async () => {
    metrics.mockRejectedValue(new Error("down"));
    renderPage();
    await screen.findByText("Loop 1");
    expect(
      screen.getByText(
        "Messages that send themselves when someone does something: signs up, buys, goes quiet."
      )
    ).toBeTruthy();
  });

  it("keeps a real zero count as 0, not unknown", async () => {
    renderPage();
    const chips = screen.getByRole("radiogroup", {
      name: "Filter Loops by status",
    });
    await waitFor(() => {
      const draft = within(chips).getByRole("radio", { name: /^Draft/ });
      expect(draft.textContent).toContain("0");
      expect(within(draft).queryByText("No data")).toBeNull();
    });
  });

  it("opens the Loop when a row is clicked", async () => {
    renderPage();
    const link = await screen.findByText("Loop 2");
    fireEvent.click(link.closest("tr") as HTMLElement);
    expect(router.push).toHaveBeenCalledWith("/automations/l2");
  });

  it("shows the contract nudge", async () => {
    renderPage();
    await screen.findByText("Loop 1");
    expect(screen.getByTestId("nudge")).toBeTruthy();
  });
});

describe("AutomationsListView empty, error and unknown", () => {
  it("shows the first-run empty state with no header sentence", async () => {
    serve(() => ({ items: [], meta: { totalItems: 0 } }), {
      all: 0,
      active: 0,
      paused: 0,
      draft: 0,
    });
    renderPage();
    expect(await screen.findByText("No Loops yet")).toBeTruthy();
    expect(screen.queryByText(/Loops are live/)).toBeNull();
    expect(screen.queryByPlaceholderText("Search Loops...")).toBeNull();
  });

  it("shows No Loops match when a filtered list is empty", async () => {
    serve(() => ({ items: [], meta: { totalItems: 0 } }));
    renderPage("?status=paused");
    expect(await screen.findByText("No Loops match")).toBeTruthy();
    expect(screen.queryByText("No Loops yet")).toBeNull();
  });

  it("shows the error with what to do, never the first-run state, when the list fails", async () => {
    serve(() => {
      throw new Error("500");
    });
    renderPage();
    expect(await screen.findByText("Couldn't load your Loops")).toBeTruthy();
    expect(
      screen.getByText(/Check your connection and try again/)
    ).toBeTruthy();
    expect(screen.queryByText("No Loops yet")).toBeNull();
    expect(screen.queryByText("No Loops match")).toBeNull();
  });

  it("retries the list from Try again and shows the rows once it works", async () => {
    let fail = true;
    serve(() => {
      if (fail) throw new Error("500");
      return { items: [loop(1)], meta: { totalItems: 1 } };
    });
    renderPage();
    await screen.findByText("Couldn't load your Loops");
    fail = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Loop 1")).toBeTruthy();
    expect(screen.queryByText("Couldn't load your Loops")).toBeNull();
  });

  it("skips rows without an id and names an unnamed Loop", async () => {
    serve(() => ({
      items: [{ name: "No id" }, loop(1, { name: "" })],
      meta: { totalItems: 2 },
    }));
    renderPage();
    expect(await screen.findByText("Untitled Loop")).toBeTruthy();
    expect(screen.queryByText("No id")).toBeNull();
  });

  it("shows a loading skeleton before the first page lands", async () => {
    serve(() => new Promise(() => undefined));
    renderPage();
    expect(screen.queryByText("No Loops match")).toBeNull();
    expect(screen.queryByText("No Loops yet")).toBeNull();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("accepts a bare array response and falls back to Page n", async () => {
    serve(() => loops(1, 10));
    renderPage();
    await screen.findByText("Loop 1");
    expect(screen.getByText("Page 1")).toBeTruthy();
    expect(
      (screen.getByRole("button", { name: "Next" }) as HTMLButtonElement)
        .disabled
    ).toBe(false);
    expect(
      (screen.getByRole("button", { name: "Previous" }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
  });

  it("hides pagination for a short bare array", async () => {
    serve(() => loops(1, 3));
    renderPage();
    await screen.findByText("Loop 1");
    expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
  });
});

describe("AutomationsListView filters", () => {
  it("maps each status chip to the list query and puts it in the URL", async () => {
    renderPage();
    await screen.findByText("Loop 1");
    fireEvent.click(screen.getByRole("radio", { name: /^Live/ }));
    await waitFor(() =>
      expect(list).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
        status: "active",
      })
    );
    expect(lastUrl()).toBe("?status=active");
    expect(urlUpdates.at(-1)?.history).toBe("replace");
    fireEvent.click(screen.getByRole("radio", { name: /^Paused/ }));
    await waitFor(() =>
      expect(list).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
        status: "paused",
      })
    );
    fireEvent.click(screen.getByRole("radio", { name: /^Draft/ }));
    await waitFor(() =>
      expect(list).toHaveBeenCalledWith({ page: 1, limit: 10, tab: "drafts" })
    );
    fireEvent.click(screen.getByRole("radio", { name: /^All/ }));
    await waitFor(() => expect(lastUrl()).toBe(""));
  });

  it("starts on the filter in the URL", async () => {
    renderPage("?status=draft");
    await waitFor(() =>
      expect(list).toHaveBeenCalledWith({ page: 1, limit: 10, tab: "drafts" })
    );
    expect(
      screen.getByRole("radio", { name: /^Draft/ }).getAttribute("aria-checked")
    ).toBe("true");
  });

  it("falls back to All for an unknown filter in the URL", async () => {
    renderPage("?status=bogus");
    await screen.findByText("Loop 1");
    expect(
      screen.getByRole("radio", { name: /^All/ }).getAttribute("aria-checked")
    ).toBe("true");
    expect(list).toHaveBeenCalledWith({ page: 1, limit: 10 });
  });
});

describe("AutomationsListView search", () => {
  const type = (v: string) =>
    fireEvent.change(screen.getByPlaceholderText("Search Loops..."), {
      target: { value: v },
    });

  it("debounces by 350ms, trims, and uses the search endpoint", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    search.mockResolvedValue({
      items: [loop(9, { name: "Found" })],
      meta: { totalItems: 1 },
    });
    renderPage();
    await screen.findByText("Loop 1");

    type("  wel");
    type("  welcome  ");
    await act(async () => {
      vi.advanceTimersByTime(300);
    });
    expect(search).not.toHaveBeenCalled();
    await act(async () => {
      vi.advanceTimersByTime(60);
    });
    await waitFor(() =>
      expect(search).toHaveBeenCalledWith({ q: "welcome", page: 1, limit: 10 })
    );
    expect(await screen.findByText("Found")).toBeTruthy();
    expect(search).toHaveBeenCalledTimes(1);
  });

  it("ignores the status filter while a search is active", async () => {
    search.mockResolvedValue({
      items: [loop(9, { name: "Found" })],
      meta: { totalItems: 1 },
    });
    renderPage("?status=paused");
    await screen.findByText("Loop 1");
    type("abc");
    await waitFor(() => expect(search).toHaveBeenCalledTimes(1), {
      timeout: 2000,
    });
    expect(search.mock.calls[0][0]).toEqual({ q: "abc", page: 1, limit: 10 });
  });

  it("shows No Loops match, not the first-run state, for a search with no hits", async () => {
    search.mockResolvedValue({ items: [], meta: { totalItems: 0 } });
    renderPage();
    await screen.findByText("Loop 1");
    type("zzz");
    expect(
      await screen.findByText("No Loops match", {}, { timeout: 2000 })
    ).toBeTruthy();
    expect(screen.queryByText("No Loops yet")).toBeNull();
  });

  it("clearing the box returns to the list endpoint", async () => {
    search.mockResolvedValue({ items: [], meta: { totalItems: 0 } });
    renderPage();
    await screen.findByText("Loop 1");
    type("zzz");
    await screen.findByText("No Loops match", {}, { timeout: 2000 });
    type("   ");
    expect(
      await screen.findByText("Loop 1", {}, { timeout: 2000 })
    ).toBeTruthy();
  });
});

describe("AutomationsListView URL state", () => {
  it("writes the trimmed search to the URL with replace history", async () => {
    search.mockResolvedValue({ items: [], meta: { totalItems: 0 } });
    renderPage();
    await screen.findByText("Loop 1");
    fireEvent.change(screen.getByPlaceholderText("Search Loops..."), {
      target: { value: "  hi  " },
    });
    await waitFor(() => expect(lastUrl()).toBe("?q=hi"), { timeout: 2000 });
    expect(urlUpdates.at(-1)?.history).toBe("replace");
  });

  it("starts from the search and page in the URL", async () => {
    search.mockResolvedValue({ items: loops(1, 3), meta: { totalItems: 25 } });
    renderPage("?q=abc&page=2");
    await waitFor(() =>
      expect(search).toHaveBeenCalledWith({ q: "abc", page: 2, limit: 10 })
    );
    expect(
      (screen.getByPlaceholderText("Search Loops...") as HTMLInputElement).value
    ).toBe("abc");
  });

  it("falls back to page 1 for a bad page in the URL", async () => {
    renderPage("?page=-3");
    await screen.findByText("Loop 1");
    expect(list).toHaveBeenCalledWith({ page: 1, limit: 10 });
  });

  it("pushes history for a page change and drops page 1 from the URL", async () => {
    serve((q) => ({
      items: loops((Number(q.page) - 1) * 10 + 1, 10),
      meta: { totalItems: 25 },
    }));
    renderPage();
    await screen.findByText("Loop 1");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => expect(lastUrl()).toBe("?page=2"));
    expect(urlUpdates.at(-1)?.history).toBe("push");
    fireEvent.click(screen.getByRole("button", { name: "Previous" }));
    await waitFor(() => expect(lastUrl()).toBe(""));
  });

  it("resets the page in the same URL update as a filter change", async () => {
    serve((q) => ({
      items: loops((Number(q.page) - 1) * 10 + 1, 10),
      meta: { totalItems: 25 },
    }));
    renderPage("?page=2");
    await screen.findByText("Loop 11");
    fireEvent.click(screen.getByRole("radio", { name: /^Live/ }));
    await waitFor(() => expect(lastUrl()).toBe("?status=active"));
  });
});

describe("AutomationsListView pagination", () => {
  const paged = (q: Record<string, unknown>) => {
    const page = Number(q.page);
    return {
      items: loops((page - 1) * 10 + 1, page === 3 ? 5 : 10),
      meta: { totalItems: 25 },
    };
  };

  it("shows the range and total and walks forward and back", async () => {
    serve(paged);
    renderPage();
    await screen.findByText("Loop 1");
    expect(screen.getByText("Showing 1-10 of 25")).toBeTruthy();
    const prev = () =>
      screen.getByRole("button", { name: "Previous" }) as HTMLButtonElement;
    const next = () =>
      screen.getByRole("button", { name: "Next" }) as HTMLButtonElement;
    expect(prev().disabled).toBe(true);

    fireEvent.click(next());
    expect(await screen.findByText("Loop 11")).toBeTruthy();
    expect(list).toHaveBeenCalledWith({ page: 2, limit: 10 });
    expect(screen.getByText("Showing 11-20 of 25")).toBeTruthy();

    fireEvent.click(next());
    expect(await screen.findByText("Loop 21")).toBeTruthy();
    expect(screen.getByText("Showing 21-25 of 25")).toBeTruthy();
    expect(next().disabled).toBe(true);

    fireEvent.click(prev());
    expect(await screen.findByText("Loop 11")).toBeTruthy();
  });

  it("goes back to page 1 when the filter changes", async () => {
    serve(paged);
    renderPage();
    await screen.findByText("Loop 1");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await screen.findByText("Loop 11");
    fireEvent.click(screen.getByRole("radio", { name: /^Live/ }));
    await waitFor(() =>
      expect(list).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
        status: "active",
      })
    );
    expect(await screen.findByText("Showing 1-10 of 25")).toBeTruthy();
  });

  it("goes back to page 1 when the search changes", async () => {
    serve(paged);
    search.mockResolvedValue({ items: loops(1, 10), meta: { totalItems: 25 } });
    renderPage();
    await screen.findByText("Loop 1");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await screen.findByText("Loop 11");
    fireEvent.change(screen.getByPlaceholderText("Search Loops..."), {
      target: { value: "x" },
    });
    await waitFor(() =>
      expect(search).toHaveBeenCalledWith({ q: "x", page: 1, limit: 10 })
    );
  });

  it("steps back a page when a later page empties out", async () => {
    let page2Empty = false;
    serve((q) => {
      const page = Number(q.page);
      if (page === 2 && page2Empty)
        return { items: [], meta: { totalItems: 10 } };
      return {
        items: loops((page - 1) * 10 + 1, 10),
        meta: { totalItems: 25 },
      };
    });
    renderPage();
    await screen.findByText("Loop 1");
    page2Empty = true;
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() =>
      expect(list).toHaveBeenCalledWith({ page: 2, limit: 10 })
    );
    await waitFor(() => expect(screen.getByText("Loop 1")).toBeTruthy());
    expect(screen.queryByText("No Loops yet")).toBeNull();
  });
});

describe("AutomationsListView views", () => {
  it("switches to Stats and stands the list down", async () => {
    renderPage();
    await screen.findByText("Loop 1");
    const before = list.mock.calls.length;
    fireEvent.click(screen.getByRole("button", { name: "Stats" }));
    expect(await screen.findByTestId("stats-view")).toBeTruthy();
    expect(screen.queryByText("Loop 1")).toBeNull();
    expect(screen.queryByPlaceholderText("Search Loops...")).toBeNull();
    expect(list.mock.calls.length).toBe(before);
  });

  it("returns to the Loops view and loads the list from Stats", async () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Stats" }));
    expect(await screen.findByTestId("stats-view")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Loops" }));
    expect(await screen.findByText("Loop 1")).toBeTruthy();
  });
});

describe("AutomationsListView delete", () => {
  const openDelete = async (name = "Loop 1") => {
    await screen.findByText(name);
    fireEvent.click(
      screen.getByRole("button", { name: new RegExp(`Delete ${name}`) })
    );
  };

  it("confirms with the Loop name and Keep Loop dismisses without deleting", async () => {
    renderPage();
    await openDelete("Loop 2");
    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText("Delete Loop?")).toBeTruthy();
    expect(within(dialog).getByText("Loop 2")).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Keep Loop" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(del).not.toHaveBeenCalled();
  });

  it("deletes by id, toasts, closes and refetches every automations read", async () => {
    del.mockResolvedValue(undefined as never);
    renderPage();
    await openDelete("Loop 2");
    await screen.findByRole("alertdialog");
    const beforeLists = pageCalls().length;
    const beforeMetrics = metrics.mock.calls.length;
    fireEvent.click(screen.getByRole("button", { name: "Delete Loop" }));
    await waitFor(() => expect(del).toHaveBeenCalledWith("l2"));
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Automation deleted")
    );
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await waitFor(() =>
      expect(pageCalls().length).toBeGreaterThan(beforeLists)
    );
    await waitFor(() =>
      expect(metrics.mock.calls.length).toBeGreaterThan(beforeMetrics)
    );
  });

  it("keeps the dialog open and does not refetch when delete rejects", async () => {
    del.mockRejectedValue(new Error("Loop is live"));
    renderPage();
    await openDelete();
    await screen.findByRole("alertdialog");
    const beforeLists = pageCalls().length;
    fireEvent.click(screen.getByRole("button", { name: "Delete Loop" }));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Loop is live")
    );
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    expect(toast.success).not.toHaveBeenCalled();
    expect(pageCalls().length).toBe(beforeLists);
  });

  it("uses a generic message for a non-Error delete rejection", async () => {
    del.mockRejectedValue("x");
    renderPage();
    await openDelete();
    await screen.findByRole("alertdialog");
    fireEvent.click(screen.getByRole("button", { name: "Delete Loop" }));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Failed to delete automation")
    );
  });

  it("locks both buttons and shows Deleting while the request runs", async () => {
    del.mockReturnValue(new Promise(() => undefined));
    renderPage();
    await openDelete();
    await screen.findByRole("alertdialog");
    fireEvent.click(screen.getByRole("button", { name: "Delete Loop" }));
    const busy = (await screen.findByRole("button", {
      name: "Deleting…",
    })) as HTMLButtonElement;
    expect(busy.disabled).toBe(true);
    expect(
      (screen.getByRole("button", { name: "Keep Loop" }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
    fireEvent.keyDown(screen.getByRole("alertdialog"), { key: "Escape" });
    expect(screen.getByRole("alertdialog")).toBeTruthy();
  });
});

describe("AutomationsListView duplicate", () => {
  it("duplicates by id, refetches, toasts and opens the copy", async () => {
    dup.mockResolvedValue({ automationId: "copy-1" } as never);
    renderPage();
    await screen.findByText("Loop 3");
    const before = pageCalls().length;
    fireEvent.click(screen.getByRole("button", { name: "Duplicate Loop 3" }));
    await waitFor(() => expect(dup).toHaveBeenCalledWith("l3"));
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith("/automations/copy-1")
    );
    expect(toast.success).toHaveBeenCalledWith(
      "Loop duplicated. Opening the copy."
    );
    await waitFor(() => expect(pageCalls().length).toBeGreaterThan(before));
  });

  it("says the copy is in drafts when no id comes back, and does not navigate", async () => {
    dup.mockResolvedValue({} as never);
    renderPage();
    await screen.findByText("Loop 1");
    fireEvent.click(screen.getByRole("button", { name: "Duplicate Loop 1" }));
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        "Loop duplicated. The copy is in your drafts."
      )
    );
    expect(router.push).not.toHaveBeenCalled();
  });

  it("toasts the error, does not navigate or refetch when duplicate rejects", async () => {
    dup.mockRejectedValue(new Error("Too many Loops"));
    renderPage();
    await screen.findByText("Loop 1");
    const before = pageCalls().length;
    fireEvent.click(screen.getByRole("button", { name: "Duplicate Loop 1" }));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Too many Loops")
    );
    expect(router.push).not.toHaveBeenCalled();
    expect(pageCalls().length).toBe(before);
  });

  it("uses a generic message for a non-Error duplicate rejection", async () => {
    dup.mockRejectedValue(1);
    renderPage();
    await screen.findByText("Loop 1");
    fireEvent.click(screen.getByRole("button", { name: "Duplicate Loop 1" }));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Couldn't duplicate the Loop")
    );
  });

  it("disables every duplicate button while one copy is in flight", async () => {
    dup.mockReturnValue(new Promise(() => undefined));
    renderPage();
    await screen.findByText("Loop 1");
    fireEvent.click(screen.getByRole("button", { name: "Duplicate Loop 1" }));
    await waitFor(() =>
      expect(
        (
          screen.getByRole("button", {
            name: "Duplicate Loop 2",
          }) as HTMLButtonElement
        ).disabled
      ).toBe(true)
    );
    expect(dup).toHaveBeenCalledTimes(1);
  });
});
