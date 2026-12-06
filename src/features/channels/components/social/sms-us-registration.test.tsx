import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SmsUsRegistration } from "./sms-us-registration";
import { connectionsService } from "@/integrations";

vi.mock("@/integrations/connections.service", () => ({
  connectionsService: {
    smsA2pStatus: vi.fn(),
    smsA2pSubmit: vi.fn(),
    smsA2pRefresh: vi.fn(),
  },
}));
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({ organizationId: "org_1" }),
}));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const status = vi.mocked(connectionsService.smsA2pStatus);
const submit = vi.mocked(connectionsService.smsA2pSubmit);
const refresh = vi.mocked(connectionsService.smsA2pRefresh);

const base = {
  available: true,
  stage: null,
  hint: null,
  brandType: null,
  lastError: null,
  updatedAt: null,
  completedAt: null,
};

const renderCard = () =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({
          defaultOptions: { queries: { retry: 0 }, mutations: { retry: 0 } },
        })
      }
    >
      <SmsUsRegistration />
    </QueryClientProvider>
  );

describe("SmsUsRegistration", () => {
  beforeEach(() => vi.clearAllMocks());

  it("stays hidden when registration isn't available here", async () => {
    status.mockResolvedValue({ ...base, available: false });
    const { container } = renderCard();
    await waitFor(() => expect(status).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it("offers to register when nothing is submitted", async () => {
    status.mockResolvedValue(base);
    renderCard();
    expect(
      await screen.findByRole("button", { name: "Register" })
    ).toBeInTheDocument();
  });

  it("shows review progress and checks on request", async () => {
    status.mockResolvedValue({
      ...base,
      stage: "CAMPAIGN_IN_REVIEW",
      hint: "Carriers are reviewing your campaign.",
    });
    refresh.mockResolvedValue({
      ...base,
      stage: "COMPLETE",
      hint: "Registered. Your number can text US phones.",
    });
    renderCard();
    expect(
      await screen.findByText("Carriers are reviewing your campaign.")
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Register" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Check now" }));
    expect(
      await screen.findByText("Registered. Your number can text US phones.")
    ).toBeInTheDocument();
  });

  it("shows the rejection reason and lets them resubmit", async () => {
    status.mockResolvedValue({
      ...base,
      stage: "BRAND_FAILED",
      hint: "The brand registration failed.",
      lastError: "EIN does not match.",
    });
    renderCard();
    expect(await screen.findByText("EIN does not match.")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Fix and resubmit" })
    ).toBeInTheDocument();
  });

  it("lists what is missing instead of submitting an incomplete form", async () => {
    status.mockResolvedValue(base);
    renderCard();
    fireEvent.click(await screen.findByRole("button", { name: "Register" }));
    fireEvent.click(screen.getByRole("button", { name: "Submit for review" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Legal business name is required."
    );
    expect(submit).not.toHaveBeenCalled();
  });
});
