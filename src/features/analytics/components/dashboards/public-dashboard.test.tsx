import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { StrictMode } from "react";
import { describe, expect, it, vi } from "vitest";

import { PublicDashboard } from "./public-dashboard";

const { recordView } = vi.hoisted(() => ({
  recordView: vi.fn(() => Promise.resolve()),
}));
vi.mock("@/features/analytics/dashboards.service", () => ({
  dashboardsApi: {
    published: vi.fn(() => Promise.resolve(null)),
    recordView,
  },
}));

describe("PublicDashboard", () => {
  it("records a view once per token, even under StrictMode", () => {
    const qc = new QueryClient();
    render(
      <StrictMode>
        <QueryClientProvider client={qc}>
          <PublicDashboard token="tok" />
        </QueryClientProvider>
      </StrictMode>
    );
    expect(recordView).toHaveBeenCalledTimes(1);
  });
});
