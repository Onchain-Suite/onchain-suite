import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { Ga4ConnectForm } from "./ga4-connect-form";
import { connectorFor } from "@/integrations/data/connectors";
import { ga4Service } from "@/integrations/ga4.service";
import type { ConnectorDef } from "@/integrations/types/connectors";

vi.mock("@/integrations/ga4.service", () => ({
  ga4Service: { serviceAccount: vi.fn() },
}));
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({ organizationId: "org_1" }),
}));

const serviceAccount = vi.mocked(ga4Service.serviceAccount);
const ga4 = connectorFor("ga4") as ConnectorDef;
const EMAIL = "ws-org1@ocs.iam.gserviceaccount.com";

function renderForm() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <Ga4ConnectForm def={ga4} orgId="org_1" />
    </QueryClientProvider>
  );
}

describe("Ga4ConnectForm", () => {
  beforeEach(() => {
    serviceAccount.mockReset();
  });

  it("walks through adding the workspace account, with no key file", async () => {
    serviceAccount.mockResolvedValue({
      available: true,
      email: EMAIL,
      reason: null,
    });
    renderForm();

    expect(await screen.findByText(EMAIL)).toBeTruthy();
    expect(screen.getByText(/Property access management/)).toBeTruthy();
    expect(screen.getByText(/user-scoped custom dimension/)).toBeTruthy();
    expect(screen.getByLabelText("Property ID")).toBeTruthy();
    expect(screen.queryByLabelText("Service account key (JSON)")).toBeNull();
    expect(screen.queryByText(/Google Cloud → IAM/)).toBeNull();
  });

  it("keeps the key file one click away", async () => {
    serviceAccount.mockResolvedValue({
      available: true,
      email: EMAIL,
      reason: null,
    });
    renderForm();

    // Text, not role: a role query over a whole form is slow under load.
    fireEvent.click(
      await screen.findByText("Use your own service account instead")
    );
    expect(screen.getByLabelText("Service account key (JSON)")).toBeTruthy();
    expect(screen.queryByText(EMAIL)).toBeNull();
  });

  it("is today's key-file form when unavailable, with the reason", async () => {
    serviceAccount.mockResolvedValue({
      available: false,
      email: null,
      reason: "Workspace accounts are paused.",
    });
    renderForm();

    expect(
      await screen.findByText("Workspace accounts are paused.")
    ).toBeTruthy();
    expect(screen.getByLabelText("Service account key (JSON)")).toBeTruthy();
    expect(screen.getByText(/Google Cloud → IAM/)).toBeTruthy();
  });

  it("falls back to the key-file form when the read fails", async () => {
    serviceAccount.mockRejectedValue(new Error("boom"));
    renderForm();

    expect(
      await screen.findByLabelText("Service account key (JSON)")
    ).toBeTruthy();
  });
});
