import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MetaLeadAdsPanel } from "./meta-lead-ads-panel";
import type { MetaLeadAdsStatus } from "@/integrations/contracts";
import { metaLeadAdsService } from "@/integrations/meta-lead-ads.service";
import type * as OauthServiceModule from "@/integrations/oauth.service";

vi.mock("@/integrations/meta-lead-ads.service", () => ({
  metaLeadAdsService: {
    status: vi.fn(),
    pages: vi.fn(),
    subscribe: vi.fn(),
    unsubscribe: vi.fn(),
    forms: vi.fn(),
    saveForm: vi.fn(),
    disconnect: vi.fn(),
  },
}));
vi.mock("@/integrations/oauth.service", async (importOriginal) => {
  const actual = await importOriginal<typeof OauthServiceModule>();
  return {
    oauthService: { ...actual.oauthService, status: vi.fn(async () => null) },
  };
});
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({ organizationId: "org_1" }),
}));
vi.mock("@/hooks/client/use-my-org-role", () => ({
  useMyOrgRole: () => ({ role: "ADMIN", loading: false }),
}));
vi.mock("@/audience", () => ({
  audienceQueries: {
    segments: () => ({
      queryKey: ["audience", "segments"],
      queryFn: async () => [{ id: "l1", name: "Meta leads" }],
    }),
  },
}));

const svc = vi.mocked(metaLeadAdsService);

const status = (over: Partial<MetaLeadAdsStatus> = {}): MetaLeadAdsStatus => ({
  configured: true,
  connected: true,
  account: { userId: "1", name: "Ada Lovelace" },
  tokenExpiresAt: null,
  reconnectRequired: false,
  pages: [
    {
      pageId: "111",
      name: "Acme",
      subscribedAt: "2026-12-15T10:00:00Z",
      leads: 42,
      lastLeadAt: null,
      lastError: null,
      subscription: "active",
      parkedLeads: 0,
    },
  ],
  leads: 42,
  lastLeadAt: null,
  ...over,
});

function renderPanel() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MetaLeadAdsPanel />
    </QueryClientProvider>
  );
}

describe("MetaLeadAdsPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    svc.forms.mockResolvedValue({ forms: [], pagesUnavailable: [] });
    svc.pages.mockResolvedValue([]);
  });

  it("says plainly when this deployment has no Meta app", async () => {
    svc.status.mockResolvedValue(
      status({ configured: false, connected: false, account: null })
    );
    renderPanel();
    expect(
      await screen.findByText("Not configured on this deployment")
    ).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("hands off to Facebook, back to Sources, with the review note", async () => {
    svc.status.mockResolvedValue(status({ connected: false, account: null }));
    renderPanel();
    const link = await screen.findByRole("link", {
      name: /Continue with Facebook/,
    });
    const href = link.getAttribute("href") ?? "";
    expect(href).toContain("/oauth/meta_lead_ads/authorize");
    expect(href).toContain(
      `returnTo=${encodeURIComponent("/integrations?tab=sources")}`
    );
    expect(screen.getByText(/Meta is still reviewing our app/)).toBeVisible();
  });

  it("lists Pages, disabling the ones it cannot switch on, with the reason", async () => {
    svc.status.mockResolvedValue(status());
    svc.pages.mockResolvedValue([
      {
        pageId: "111",
        name: "Acme",
        canReadLeads: true,
        subscribed: true,
        heldByAnotherWorkspace: false,
      },
      {
        pageId: "222",
        name: "Held",
        canReadLeads: true,
        subscribed: false,
        heldByAnotherWorkspace: true,
      },
      {
        pageId: "333",
        name: "No task",
        canReadLeads: false,
        subscribed: false,
        heldByAnotherWorkspace: false,
      },
      {
        pageId: "444",
        name: "Fresh",
        canReadLeads: true,
        subscribed: false,
        heldByAnotherWorkspace: false,
      },
    ]);
    svc.subscribe.mockResolvedValue(status());
    renderPanel();

    expect(await screen.findByText("Connected as Ada Lovelace")).toBeVisible();
    const acme = await screen.findByRole("switch", {
      name: "Receive leads from Acme",
    });
    expect(acme).toBeChecked();
    expect(screen.getAllByText("42 leads")).toHaveLength(2);
    expect(
      screen.getByRole("switch", { name: "Receive leads from Held" })
    ).toBeDisabled();
    expect(
      screen.getByText(/A Page sends leads to one workspace only/)
    ).toBeVisible();
    expect(
      screen.getByRole("switch", { name: "Receive leads from No task" })
    ).toBeDisabled();

    fireEvent.click(
      screen.getByRole("switch", { name: "Receive leads from Fresh" })
    );
    await waitFor(() =>
      expect(svc.subscribe).toHaveBeenCalledWith("444", "org_1")
    );
  });

  it("asks for a reconnect and keeps showing the Pages already on", async () => {
    svc.status.mockResolvedValue(status({ reconnectRequired: true }));
    renderPanel();
    expect(await screen.findByText("Reconnect with Facebook")).toBeVisible();
    expect(
      await screen.findByRole("link", { name: /Reconnect with Facebook/ })
    ).toBeInTheDocument();
    expect(screen.getByText("Acme")).toBeVisible();
    expect(svc.pages).not.toHaveBeenCalled();
    expect(screen.queryByRole("switch")).toBeNull();
  });

  it("says unchecked Page subscriptions honestly", async () => {
    svc.status.mockResolvedValue(
      status({
        reconnectRequired: true,
        pages: status().pages.map((p) => ({
          ...p,
          subscription: "unknown",
          parkedLeads: 4,
        })),
      })
    );
    renderPanel();
    expect(await screen.findByText(/Couldn't check with Meta/)).toBeVisible();
    expect(
      screen.getByText(
        "4 leads waiting, they'll arrive after you reconnect or re-subscribe."
      )
    ).toBeVisible();
  });

  it("keeps every-lead opt-in off by default and saves it with the form's routing", async () => {
    svc.status.mockResolvedValue(status());
    svc.forms.mockResolvedValue({
      forms: [
        {
          formId: "987",
          name: "Waitlist",
          pageId: "111",
          pageName: "Acme",
          status: "ACTIVE",
          leads: 2,
          lastLeadAt: null,
          listId: "l1",
          tags: ["Meta"],
          consentMode: null,
        },
      ],
      pagesUnavailable: [],
    });
    svc.saveForm.mockImplementation(async (formId, body) => ({
      formId,
      name: "Waitlist",
      pageId: "111",
      pageName: "Acme",
      status: "ACTIVE",
      leads: 2,
      lastLeadAt: null,
      listId: body.listId,
      tags: body.tags,
      consentMode: body.consentMode ?? null,
    }));
    renderPanel();
    const consent = await screen.findByRole("switch", {
      name: "Count every lead as opted in (this form is a sign-up form)",
    });
    expect(consent).not.toBeChecked();
    fireEvent.click(consent);
    await waitFor(() =>
      expect(svc.saveForm).toHaveBeenCalledWith(
        "987",
        { listId: "l1", tags: ["Meta"], consentMode: "every_submission" },
        "org_1"
      )
    );
    await waitFor(() => expect(consent).toBeChecked());
  });

  it("says what stops and what stays before disconnecting", async () => {
    svc.status.mockResolvedValue(status());
    svc.disconnect.mockResolvedValue(undefined);
    renderPanel();
    fireEvent.click(
      await screen.findByRole("button", { name: "Disconnect Meta Lead Ads" })
    );
    expect(
      await screen.findByText(/New leads from your Pages stop arriving/)
    ).toBeVisible();
    expect(screen.getByText(/Contacts already here stay/)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Disconnect" }));
    await waitFor(() => expect(svc.disconnect).toHaveBeenCalledWith("org_1"));
  });
});
