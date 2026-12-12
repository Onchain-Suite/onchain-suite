import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { useSenderListInvalidate } from "./use-sender-list-invalidate";
import { senderIdentitiesQueries } from "@/settings/sender-identities.service";

describe("useSenderListInvalidate", () => {
  it("re-reads the sender list of the organization", async () => {
    const client = new QueryClient();
    const invalidate = vi.spyOn(client, "invalidateQueries");
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useSenderListInvalidate("org_1"), {
      wrapper,
    });

    await result.current();

    expect(invalidate).toHaveBeenCalledWith({
      queryKey: senderIdentitiesQueries.list("org_1").queryKey,
    });
  });
});
