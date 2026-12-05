import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, waitFor } from "@testing-library/react";
import { StrictMode } from "react";
import { describe, expect, it, vi } from "vitest";

import { SegmentDetailPage } from "./detail";

const { markSegmentUsed } = vi.hoisted(() => ({
  markSegmentUsed: vi.fn(() => Promise.resolve({})),
}));
vi.mock("next/navigation", () => ({ useParams: () => ({ id: "seg1" }) }));
vi.mock("@/features/intelligence/intelligence.service", () => ({
  intelligenceService: {
    markSegmentUsed,
    getSegment: vi.fn(() => Promise.resolve(null)),
    getSegmentProfiles: vi.fn(() => Promise.resolve(null)),
  },
}));

describe("SegmentDetailPage", () => {
  it("marks the segment used once under StrictMode", async () => {
    const qc = new QueryClient();
    render(
      <StrictMode>
        <QueryClientProvider client={qc}>
          <SegmentDetailPage />
        </QueryClientProvider>
      </StrictMode>
    );
    await waitFor(() => expect(markSegmentUsed).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 100));
    expect(markSegmentUsed).toHaveBeenCalledTimes(1);
  });
});
