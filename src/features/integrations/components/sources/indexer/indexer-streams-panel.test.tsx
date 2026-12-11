import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { IndexerStreamsPanel } from "./indexer-streams-panel";
import type { IndexerStreamEndpoint } from "@/integrations/contracts";
import { PUSH_INGEST } from "@/integrations/data/push-sources";
import { indexerStreamsService } from "@/integrations/indexer-streams.service";

vi.mock("@/integrations/indexer-streams.service", () => ({
  indexerStreamsService: {
    list: vi.fn(),
    create: vi.fn(),
    setSigningSecret: vi.fn(),
    rotate: vi.fn(),
    remove: vi.fn(),
  },
}));
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({ organizationId: "org_1" }),
}));
vi.mock("@/hooks/client/use-my-org-role", () => ({
  useMyOrgRole: () => ({ role: "OWNER", loading: false }),
}));

const svc = vi.mocked(indexerStreamsService);

const endpoint = (
  over: Partial<IndexerStreamEndpoint> = {}
): IndexerStreamEndpoint => ({
  provider: "alchemy",
  url: "https://api.example/integrations/indexer/hooks/tok_1",
  hasSigningSecret: false,
  signatureSupported: true,
  createdAt: "2026-12-11T10:00:00Z",
  lastDeliveryAt: null,
  deliveryCount: 0,
  ...over,
});

function renderPanel() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <IndexerStreamsPanel fallback={PUSH_INGEST.indexer} />
    </QueryClientProvider>
  );
}

describe("IndexerStreamsPanel", () => {
  beforeEach(() => vi.resetAllMocks());

  it("keeps the header instructions when the server has no URLs yet", async () => {
    svc.list.mockResolvedValue(null);
    renderPanel();
    expect(
      await screen.findByText(/alchemy, quicknode, goldsky or moralis/)
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Create webhook URL" })).toBe(
      null
    );
  });

  it("creates a URL only on click, then shows where it goes", async () => {
    svc.list.mockResolvedValue([]);
    renderPanel();
    const create = await screen.findByRole("button", {
      name: "Create webhook URL",
    });
    expect(svc.create).not.toHaveBeenCalled();

    svc.create.mockResolvedValue(endpoint());
    fireEvent.click(create);
    await waitFor(() =>
      expect(svc.create).toHaveBeenCalledWith("alchemy", "org_1")
    );
    expect(await screen.findByText(endpoint().url)).toBeTruthy();
    expect(screen.getByText(/Dashboard → Data → Webhooks/)).toBeTruthy();
    expect(screen.getByText("Waiting for the first delivery")).toBeTruthy();
    expect(screen.getByLabelText(/Signing key/)).toHaveAttribute(
      "type",
      "password"
    );
  });

  it("saves the signing secret and never shows it again", async () => {
    svc.list.mockResolvedValue([endpoint()]);
    renderPanel();
    const input = await screen.findByLabelText(/Signing key/);

    svc.setSigningSecret.mockResolvedValue(
      endpoint({ hasSigningSecret: true })
    );
    fireEvent.change(input, { target: { value: " key_1 " } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(svc.setSigningSecret).toHaveBeenCalledWith(
        "alchemy",
        "key_1",
        "org_1"
      )
    );
    expect(await screen.findByText("Signature checked")).toBeTruthy();
    expect(screen.queryByDisplayValue("key_1")).toBeNull();
  });

  it("offers the header route note for QuickNode, not for Alchemy", async () => {
    svc.list.mockResolvedValue([]);
    renderPanel();
    await screen.findByRole("button", { name: "Create webhook URL" });
    expect(screen.queryByText(/secret key header/)).toBeNull();

    fireEvent.click(screen.getByLabelText(/QuickNode/));
    expect(await screen.findByText(/secret key header/)).toBeTruthy();
  });

  it("confirms before rotating", async () => {
    svc.list.mockResolvedValue([endpoint({ provider: "moralis" })]);
    renderPanel();
    fireEvent.click(await screen.findByRole("button", { name: "Rotate URL" }));
    expect(await screen.findByText(/stops working straight away/)).toBeTruthy();
    expect(svc.rotate).not.toHaveBeenCalled();

    svc.rotate.mockResolvedValue(
      endpoint({ provider: "moralis", url: "https://new" })
    );
    const buttons = screen.getAllByRole("button", { name: "Rotate URL" });
    fireEvent.click(buttons[buttons.length - 1]);
    await waitFor(() =>
      expect(svc.rotate).toHaveBeenCalledWith("moralis", "org_1")
    );
    expect(await screen.findByText("https://new")).toBeTruthy();
  });
});
