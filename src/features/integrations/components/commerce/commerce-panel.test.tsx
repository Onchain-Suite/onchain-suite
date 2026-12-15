import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CommercePanel } from "./commerce-panel";
import type * as AudienceModule from "@/audience";
import { commerceService } from "@/integrations/commerce.service";
import type {
  CommerceProvider,
  CommerceStatus,
} from "@/integrations/contracts";
import { ConnectionsError } from "@/integrations/utils/connection-errors";

vi.mock("@/integrations/commerce.service", () => ({
  commerceService: {
    status: vi.fn(),
    settings: vi.fn(),
    saveSettings: vi.fn(),
    sync: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn(),
    shopifyConnect: vi.fn(),
    wooConnect: vi.fn(),
    wooKeys: vi.fn(),
    declareWooConsent: vi.fn(),
    disconnect: vi.fn(),
  },
}));
vi.mock("@/integrations/hooks/use-connections", () => ({
  useConnections: () => ({
    organizationId: "org_1",
    canManage: true,
    roleLoading: false,
  }),
}));
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({ organizationId: "org_1" }),
}));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams("shop=acme.myshopify.com"),
}));
vi.mock("@/audience", async (orig) => ({
  ...(await orig<typeof AudienceModule>()),
  audienceQueries: {
    segments: () => ({ queryKey: ["segments"], queryFn: async () => [] }),
  },
}));

const svc = vi.mocked(commerceService);

const connected = (over: Partial<CommerceStatus> = {}): CommerceStatus => ({
  connected: true,
  store: { domain: "acme.myshopify.com", name: "Acme", currency: "USD" },
  sync: {
    state: "live",
    customers: 1200,
    orders: 3400,
    startedAt: null,
    finishedAt: null,
    lastEventAt: null,
    error: null,
  },
  webhooks: "active",
  needsConsentDeclaration: false,
  ...over,
});

function renderPanel(provider: CommerceProvider) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <CommercePanel provider={provider} />
    </QueryClientProvider>
  );
}

describe("CommercePanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    svc.settings.mockResolvedValue({
      listId: null,
      tags: [],
      ordersSince: "90d",
      importNonSubscribed: false,
      saved: false,
      updatedAt: null,
    });
  });

  it("prefills Shopify's install link and explains a store in use", async () => {
    svc.status.mockResolvedValue({ ...connected(), connected: false });
    svc.shopifyConnect.mockRejectedValue(
      new ConnectionsError("in use", "SHOPIFY_SHOP_IN_USE", 409)
    );
    renderPanel("shopify");
    const input = await screen.findByLabelText("Store address");
    expect(input).toHaveValue("acme.myshopify.com");
    fireEvent.click(screen.getByRole("button", { name: "Connect Shopify" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /already connected to another OnchainSuite workspace/
    );
    expect(svc.shopifyConnect).toHaveBeenCalledWith(
      "acme.myshopify.com",
      "org_1"
    );
  });

  it("shows the store and offers no Pause on a server without it", async () => {
    svc.status.mockResolvedValue(connected());
    renderPanel("shopify");
    expect(await screen.findByText("Acme")).toBeInTheDocument();
    expect(screen.getByText("1,200")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sync now" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Pause sync" })).toBeNull();
  });

  it("says Shopify deletes Shopify-only contacts, and offers Pause", async () => {
    svc.status.mockResolvedValue(connected({ paused: false, pausedAt: null }));
    renderPanel("shopify");
    fireEvent.click(
      await screen.findByRole("button", { name: "Disconnect Shopify" })
    );
    expect(
      await screen.findByText(/delete contacts that came only from Shopify/)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Pause sync instead" })
    ).toBeInTheDocument();
  });

  it("keeps WooCommerce contacts on disconnect and asks for consent", async () => {
    svc.status.mockResolvedValue(
      connected({
        store: { domain: "shop.example.com", name: null, currency: null },
        needsConsentDeclaration: true,
      })
    );
    renderPanel("woocommerce");
    expect(
      await screen.findByText(/held, not mailable, until you say how/)
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Disconnect WooCommerce" })
    );
    expect(await screen.findByText(/Your contacts stay/)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Pause sync instead" })
    ).toBeNull();
  });

  it("offers pasting WooCommerce keys instead", async () => {
    svc.status.mockResolvedValue({ ...connected(), connected: false });
    renderPanel("woocommerce");
    fireEvent.click(
      await screen.findByRole("button", { name: "Paste keys instead" })
    );
    expect(screen.getByLabelText("Consumer secret")).toHaveAttribute(
      "type",
      "password"
    );
  });
});
