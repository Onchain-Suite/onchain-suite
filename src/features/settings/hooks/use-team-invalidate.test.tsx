import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { useTeamInvalidate } from "./use-team-invalidate";
import { billingKeys } from "@/billing";
import { accountKeys } from "@/settings/account.queries";

describe("useTeamInvalidate", () => {
  it("re-reads the roster and the seat meter of the organization", async () => {
    const client = new QueryClient();
    const invalidate = vi.spyOn(client, "invalidateQueries");
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useTeamInvalidate("org_1"), {
      wrapper,
    });

    await result.current();

    expect(invalidate).toHaveBeenCalledWith({
      queryKey: accountKeys.members("org_1"),
    });
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: billingKeys.planUsage("org_1"),
    });
  });
});
