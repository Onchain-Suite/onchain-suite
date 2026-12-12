import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useSenderIdentitiesList } from "./use-sender-identities-list";
import type { SenderIdentity } from "@/settings/contracts";

const org = vi.hoisted(() => ({ id: "org_1" as string | null }));
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({
    organizationId: org.id,
    orgHeaders: undefined,
    session: null,
  }),
}));
const api = vi.hoisted(() => ({
  listSenderIdentities: vi.fn(),
  getDomainAuthentication: vi.fn(),
}));
vi.mock("@/settings/sender-identities-identities.service", () => ({
  senderIdentitiesIdentitiesService: api,
}));

const sender = (id: string): SenderIdentity => ({
  id,
  email: `${id}@acme.xyz`,
  name: id,
  domain: "acme.xyz",
  dkim: true,
  spf: true,
  status: "verified",
  isDefault: false,
});

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useSenderIdentitiesList(), { wrapper });
}

beforeEach(() => {
  vi.clearAllMocks();
  org.id = "org_1";
  api.getDomainAuthentication.mockResolvedValue([]);
});

describe("useSenderIdentitiesList", () => {
  it("is loading, then lists the senders five to a page", async () => {
    api.listSenderIdentities.mockResolvedValue(
      ["a", "b", "c", "d", "e", "f"].map(sender)
    );
    const { result } = setup();
    expect(result.current.isLoading).toBe(true);

    await waitFor(() => expect(result.current.senders).toHaveLength(6));
    expect(result.current.pager.items).toHaveLength(5);
    expect(result.current.organizationId).toBe("org_1");
  });

  it("reads a failed load as no senders", async () => {
    api.listSenderIdentities.mockRejectedValue(new Error("down"));
    const { result } = setup();

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.senders).toEqual([]);
  });

  it("never fetches without an organization", () => {
    org.id = null;
    const { result } = setup();

    expect(result.current.isLoading).toBe(false);
    expect(result.current.senders).toEqual([]);
    expect(api.listSenderIdentities).not.toHaveBeenCalled();
  });
});
