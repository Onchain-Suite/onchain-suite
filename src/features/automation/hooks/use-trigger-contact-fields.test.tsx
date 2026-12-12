import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useTriggerContactFields } from "./use-trigger-contact-fields";

const getContactFields = vi.fn();
vi.mock("@/audience", async (orig) => {
  const actual = await orig<Record<string, unknown>>();
  const { queryOptions } = await import("@tanstack/react-query");
  return {
    ...actual,
    audienceQueries: {
      ...(actual.audienceQueries as object),
      contactFields: () =>
        queryOptions({
          queryKey: ["audience", "contact-fields-test"],
          queryFn: () => getContactFields(),
        }),
    },
  };
});

const client = new QueryClient();
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);

beforeEach(() => {
  client.clear();
  getContactFields.mockReset();
});

describe("useTriggerContactFields", () => {
  it("is pending with unknown fields before the read lands", () => {
    getContactFields.mockReturnValue(new Promise(() => undefined));
    const { result } = renderHook(() => useTriggerContactFields(), { wrapper });
    expect(result.current).toEqual({ pending: true, fields: null });
  });

  it("maps definitions, dropping blank keys and defaulting the label", async () => {
    getContactFields.mockResolvedValue([
      { key: " plan ", label: " ", type: "text", options: [] },
      { key: " ", label: "x", type: "text", options: [] },
    ]);
    const { result } = renderHook(() => useTriggerContactFields(), { wrapper });
    await waitFor(() => expect(result.current.pending).toBe(false));
    expect(result.current.fields?.map((f) => [f.key, f.label])).toEqual([
      ["plan", "plan"],
    ]);
  });

  it("keeps null as null (backend has no fields route), not an empty list", async () => {
    getContactFields.mockResolvedValue(null);
    const { result } = renderHook(() => useTriggerContactFields(), { wrapper });
    await waitFor(() => expect(result.current.pending).toBe(false));
    expect(result.current.fields).toBeNull();
  });
});
