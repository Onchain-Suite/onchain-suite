import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LiveUpdates } from "./live-updates";
import type { IdentityWebhook } from "@/integrations/contracts";
import { CONNECTORS } from "@/integrations/data/connectors";
import { IDENTITY_WEBHOOKS } from "@/integrations/data/identity-webhooks";
import { identityWebhooksService } from "@/integrations/identity-webhooks.service";
import type { ConnectorDef } from "@/integrations/types/connectors";

vi.mock("@/integrations/identity-webhooks.service", () => ({
  identityWebhooksService: {
    get: vi.fn(),
    saveSecret: vi.fn(),
    remove: vi.fn(),
  },
}));
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({ organizationId: "org_1" }),
}));

const get = vi.mocked(identityWebhooksService.get);
const saveSecret = vi.mocked(identityWebhooksService.saveSecret);

const privy = CONNECTORS.get("privy") as ConnectorDef;

const hook = (over: Partial<IdentityWebhook> = {}): IdentityWebhook => ({
  url: "https://api.onchainsuite.com/hook/privy",
  secretSet: false,
  lastReceivedAt: null,
  events: ["user.created", "user.linked_account"],
  ...over,
});

function renderLive() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <LiveUpdates def={privy} vendor={IDENTITY_WEBHOOKS.privy} />
    </QueryClientProvider>
  );
}

describe("LiveUpdates", () => {
  beforeEach(() => {
    get.mockReset();
    saveSecret.mockReset();
  });

  it("walks through the setup before a secret is saved", async () => {
    get.mockResolvedValue(hook());
    renderLive();

    expect(await screen.findByText(hook().url)).toBeTruthy();
    expect(screen.getByText("user.created")).toBeTruthy();
    expect(screen.getByText("user.linked_account")).toBeTruthy();
    expect(screen.getByText(/Privy dashboard → Webhooks/)).toBeTruthy();
    const input = screen.getByLabelText(/signing secret/i);
    expect(input).toHaveAttribute("type", "password");
    expect(input).toHaveAttribute("placeholder", "whsec_…");
    expect(screen.queryByText(/Waiting for the first event/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Remove" })).toBeNull();

    saveSecret.mockResolvedValue(hook({ secretSet: true }));
    fireEvent.change(input, { target: { value: " whsec_abc " } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(saveSecret).toHaveBeenCalledWith(
        "privy",
        { signingSecret: "whsec_abc" },
        "org_1"
      )
    );
    expect(await screen.findByText("Waiting for the first event")).toBeTruthy();
  });

  it("waits for the first event once the secret is saved", async () => {
    get.mockResolvedValue(hook({ secretSet: true }));
    renderLive();

    expect(await screen.findByText("Waiting for the first event")).toBeTruthy();
    expect(screen.getByText("Signing secret saved.")).toBeTruthy();
    expect(screen.queryByLabelText(/signing secret/i)).toBeNull();
    expect(screen.getByRole("button", { name: "Remove" })).toBeTruthy();
  });

  it("says when the last event arrived", async () => {
    get.mockResolvedValue(
      hook({
        secretSet: true,
        lastReceivedAt: new Date(Date.now() - 5 * 60_000).toISOString(),
      })
    );
    renderLive();

    expect(await screen.findByText(/^Last event /)).toHaveTextContent(
      "Last event 5 minutes ago"
    );
  });

  it("renders nothing when the server has no webhook route", async () => {
    get.mockResolvedValue(null);
    const { container } = renderLive();
    await waitFor(() => expect(get).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });
});
