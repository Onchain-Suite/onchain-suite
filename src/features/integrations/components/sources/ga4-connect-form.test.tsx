import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { Ga4ConnectForm } from "./ga4-connect-form";
import { connectorFor } from "@/integrations/data/connectors";
import { ga4Service } from "@/integrations/ga4.service";
import type { ConnectorDef } from "@/integrations/types/connectors";

vi.mock("@/integrations/ga4.service", () => ({
  ga4Service: { serviceAccount: vi.fn(), provisionServiceAccount: vi.fn() },
}));
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({ organizationId: "org_1" }),
}));

const serviceAccount = vi.mocked(ga4Service.serviceAccount);
const provision = vi.mocked(ga4Service.provisionServiceAccount);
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
    provision.mockReset();
  });

  it("walks through adding the workspace account, with no key file", async () => {
    serviceAccount.mockResolvedValue({
      available: true,
      provisioned: true,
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
    expect(screen.queryByText("Get your access email")).toBeNull();
    expect(provision).not.toHaveBeenCalled();
  });

  it("does not create the account on open: it offers a button", async () => {
    serviceAccount.mockResolvedValue({
      available: true,
      provisioned: false,
      email: null,
      reason: null,
    });
    renderForm();

    expect(await screen.findByText("Get your access email")).toBeTruthy();
    expect(screen.getByText(/Property access management/)).toBeTruthy();
    expect(screen.queryByLabelText("Service account key (JSON)")).toBeNull();
    expect(provision).not.toHaveBeenCalled();
  });

  it("creates the account on the click and shows the email", async () => {
    serviceAccount.mockResolvedValue({
      available: true,
      provisioned: false,
      email: null,
      reason: null,
    });
    provision.mockResolvedValue({
      available: true,
      provisioned: true,
      email: EMAIL,
      reason: null,
    });
    renderForm();

    fireEvent.click(await screen.findByText("Get your access email"));

    expect(await screen.findByText(EMAIL)).toBeTruthy();
    expect(provision).toHaveBeenCalledWith("org_1");
    expect(screen.getByText(/add this email as a\s+Viewer/)).toBeTruthy();
    expect(screen.queryByText("Get your access email")).toBeNull();
    expect(serviceAccount).toHaveBeenCalledTimes(1); // written, not refetched
  });

  it("says so and keeps the button when creating fails", async () => {
    serviceAccount.mockResolvedValue({
      available: true,
      provisioned: false,
      email: null,
      reason: null,
    });
    provision.mockRejectedValue(new Error("boom"));
    renderForm();

    fireEvent.click(await screen.findByText("Get your access email"));

    expect(
      await screen.findByText("Could not get the access email. Try again.")
    ).toBeTruthy();
    await waitFor(() =>
      expect(screen.getByText("Get your access email")).toBeTruthy()
    );
  });

  it("falls back to the key-file form when the server cannot create one", async () => {
    serviceAccount.mockResolvedValue({
      available: true,
      provisioned: false,
      email: null,
      reason: null,
    });
    provision.mockResolvedValue({
      available: false,
      provisioned: false,
      email: null,
      reason: "At capacity.",
    });
    renderForm();

    fireEvent.click(await screen.findByText("Get your access email"));

    expect(await screen.findByText("At capacity.")).toBeTruthy();
    expect(screen.getByLabelText("Service account key (JSON)")).toBeTruthy();
  });

  it("keeps the key file one click away", async () => {
    serviceAccount.mockResolvedValue({
      available: true,
      provisioned: true,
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
      provisioned: false,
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
