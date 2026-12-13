import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import ContractAddressNudgeDefault, {
  ContractAddressNudge,
  type ContractAddressNudgeProps,
  SETTINGS_CONTRACTS_HREF,
} from "./contract-address-nudge";

const { get, org } = vi.hoisted(() => ({
  get: vi.fn(),
  org: { id: "org_1" as string | null },
}));

vi.mock("@/lib/api-client", () => ({
  apiClient: { get, put: vi.fn(), request: vi.fn() },
}));
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({ organizationId: org.id }),
}));

const INTELLIGENCE_TITLE = "Add a contract address to enrich your data";
const AUTOMATION_TITLE = "Add a contract address for onchain triggers";

function renderNudge(props: ContractAddressNudgeProps) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <ContractAddressNudge {...props} />
    </QueryClientProvider>
  );
}

const withContracts = (contracts: unknown[]) => ({
  data: { success: true, data: { contractAddresses: contracts } },
});

beforeEach(() => {
  get.mockReset();
  org.id = "org_1";
  get.mockResolvedValue(withContracts([]));
});

describe("ContractAddressNudge: provided hasContracts", () => {
  it("shows the intelligence copy and the contracts link when there are none", () => {
    renderNudge({ context: "intelligence", hasContracts: false });
    expect(screen.getByText(INTELLIGENCE_TITLE)).toBeTruthy();
    expect(
      screen.getByText(/The AI agent and SQL queries return real onchain/)
    ).toBeTruthy();
    const link = screen.getByRole("link", { name: "Add contract" });
    expect(link.getAttribute("href")).toBe(
      "/settings?tab=account&section=contracts"
    );
    expect(SETTINGS_CONTRACTS_HREF).toBe(
      "/settings?tab=account&section=contracts"
    );
  });

  it("shows the automation copy for the automation context", () => {
    renderNudge({ context: "automation", hasContracts: false });
    expect(screen.getByText(AUTOMATION_TITLE)).toBeTruthy();
    expect(
      screen.getByText(/Onchain triggers fire from wallet activity/)
    ).toBeTruthy();
    expect(screen.queryByText(INTELLIGENCE_TITLE)).toBeNull();
  });

  it("renders nothing once a contract exists", () => {
    const { container } = renderNudge({
      context: "intelligence",
      hasContracts: true,
    });
    expect(container).toBeEmptyDOMElement();
  });

  it("does not fetch when the host provides the flag", async () => {
    renderNudge({ context: "intelligence", hasContracts: false });
    renderNudge({ context: "automation", hasContracts: true });
    await new Promise((r) => setTimeout(r, 20));
    expect(get).not.toHaveBeenCalled();
  });

  it("passes the class name to the wrapper", () => {
    const { container } = renderNudge({
      context: "automation",
      hasContracts: false,
      className: "extra-class",
    });
    expect((container.firstChild as HTMLElement).className).toContain(
      "extra-class"
    );
  });

  it("is also the default export", () => {
    expect(ContractAddressNudgeDefault).toBe(ContractAddressNudge);
  });
});

describe("ContractAddressNudge: self-fetching", () => {
  it("shows nothing while loading, then the nudge when the org has no contracts", async () => {
    const { container } = renderNudge({ context: "intelligence" });
    expect(container).toBeEmptyDOMElement();
    expect(await screen.findByText(INTELLIGENCE_TITLE)).toBeTruthy();
  });

  it("requests the project settings for the org once", async () => {
    renderNudge({ context: "intelligence" });
    await screen.findByText(INTELLIGENCE_TITLE);
    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith("/organization/project-settings", {
      headers: { "x-org-id": "org_1", "x-onchain-silent-error": "1" },
    });
  });

  it("stays hidden when the org already has a contract", async () => {
    get.mockResolvedValue(withContracts([{ chain: "base", address: "0xabc" }]));
    const { container } = renderNudge({ context: "automation" });
    await waitFor(() => expect(get).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 20));
    expect(container).toBeEmptyDOMElement();
  });

  it("does not count a contract row that lacks a chain", async () => {
    get.mockResolvedValue(withContracts([{ address: "0xabc" }]));
    renderNudge({ context: "automation" });
    expect(await screen.findByText(AUTOMATION_TITLE)).toBeTruthy();
  });

  it("shows the nudge when the request fails", async () => {
    get.mockRejectedValue(new Error("down"));
    renderNudge({ context: "intelligence" });
    expect(await screen.findByText(INTELLIGENCE_TITLE)).toBeTruthy();
  });

  it("shows the nudge without fetching when no org is selected", () => {
    org.id = null;
    renderNudge({ context: "intelligence" });
    expect(screen.getByText(INTELLIGENCE_TITLE)).toBeTruthy();
    expect(get).not.toHaveBeenCalled();
  });
});
