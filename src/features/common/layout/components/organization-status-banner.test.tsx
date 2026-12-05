import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, waitFor } from "@testing-library/react";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { authClient } from "@/lib/auth-client";

import { OrganizationStatusBanner } from "./organization-status-banner";

vi.mock("@/lib/auth-client", () => ({
  authClient: {
    useSession: vi.fn(),
  },
}));

vi.mock("sonner", () => ({
  toast: {
    error: vi.fn(),
  },
}));

const mockedUseSession = vi.mocked(authClient.useSession);
const fetchMock = vi.fn();

const setConfirmedOrg = () => {
  mockedUseSession.mockReturnValue({
    data: { session: { activeOrganizationId: "org-1" } },
  } as unknown as ReturnType<typeof authClient.useSession>);
  document.cookie = "onchain.selectedOrgId=org-1; path=/";
};

const respondWith = (body: unknown) =>
  fetchMock.mockResolvedValue({
    ok: true,
    json: async () => body,
  } as Response);

const renderBanner = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <OrganizationStatusBanner />
    </QueryClientProvider>
  );
};

describe("OrganizationStatusBanner", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal("fetch", fetchMock);
    document.cookie = "";
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders nothing and does not fetch without a confirmed org", () => {
    mockedUseSession.mockReturnValue({
      data: null,
    } as unknown as ReturnType<typeof authClient.useSession>);

    const { container } = renderBanner();
    expect(container).toBeEmptyDOMElement();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not toast when the org is active", async () => {
    setConfirmedOrg();
    respondWith({ success: true, data: { status: "active" } });

    const { container } = renderBanner();
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith("/api/v1/organization")
    );
    expect(container).toBeEmptyDOMElement();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("toasts once when the org is inactive", async () => {
    setConfirmedOrg();
    respondWith({ success: true, data: { status: "suspended" } });

    renderBanner();
    await waitFor(() => expect(toast.error).toHaveBeenCalledTimes(1));
    expect(vi.mocked(toast.error).mock.calls[0][0]).toContain("suspended");
  });
});
