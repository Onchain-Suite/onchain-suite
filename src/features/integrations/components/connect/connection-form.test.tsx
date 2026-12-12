import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ConnectionForm } from "./connection-form";
import type { OauthConnector } from "@/integrations/contracts";
import { connectorFor } from "@/integrations/data/connectors";
import type * as OauthServiceModule from "@/integrations/oauth.service";
import { oauthService } from "@/integrations/oauth.service";
import type { ConnectorDef } from "@/integrations/types/connectors";

vi.mock("@/integrations/oauth.service", async (importOriginal) => {
  const actual = await importOriginal<typeof OauthServiceModule>();
  return { oauthService: { ...actual.oauthService, status: vi.fn() } };
});
vi.mock("@/hooks/client/use-my-org-role", () => ({
  useMyOrgRole: () => ({ role: "ADMIN", loading: false }),
}));
// The key form saves through the connections mutation; only its fields matter.
vi.mock("@/integrations/hooks/use-connections", () => ({
  useConnectionMutations: () => ({
    save: { mutate: vi.fn(), isPending: false, error: null },
  }),
}));

const status = vi.mocked(oauthService.status);

const providers = (connector: OauthConnector, available: boolean) => ({
  providers: [{ connector, available, redirectUri: "" }],
});

function renderForm(id: string) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <ConnectionForm def={connectorFor(id) as ConnectorDef} orgId="org_1" />
    </QueryClientProvider>
  );
}

describe("ConnectionForm", () => {
  beforeEach(() => {
    status.mockReset();
  });

  it("offers Mailchimp sign-in when its OAuth app is set up", async () => {
    status.mockResolvedValue(providers("mailchimp", true));
    renderForm("mailchimp");

    expect(
      await screen.findByRole("link", { name: "Connect Mailchimp" })
    ).toHaveAttribute(
      "href",
      "/api/v1/organization/integrations/oauth/mailchimp/authorize?orgId=org_1"
    );
    expect(screen.queryByLabelText("API key")).toBeNull();
  });

  it("falls back to the guided key form when OAuth is unavailable", async () => {
    status.mockResolvedValue(providers("mailchimp", false));
    renderForm("mailchimp");

    expect(
      await screen.findByText("Or connect with a key")
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Connect Mailchimp" })
    ).toBeNull();
    expect(
      screen.getByRole("link", { name: "Open Mailchimp API keys" })
    ).toHaveAttribute("href", "https://admin.mailchimp.com/account/api/");
    expect(screen.getByText(/Profile → Extras → API keys/)).toBeInTheDocument();
    expect(screen.getByLabelText("API key")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Connect" })).toBeInTheDocument();
  });

  it("uses the key form on a server that does not list the provider", async () => {
    status.mockResolvedValue(providers("hubspot", true));
    renderForm("klaviyo");

    expect(await screen.findByText("Connect with a key")).toBeInTheDocument();
    expect(screen.getByLabelText("Private API key")).toBeInTheDocument();
    expect(
      screen.getByRole("list", { name: "Permissions to grant" })
    ).toHaveTextContent("Read-Only Key");
  });

  it("guides a key-only source with its deep link and permissions", () => {
    renderForm("braze");

    expect(
      screen.getByRole("link", { name: "Braze's guide to REST API keys" })
    ).toHaveAttribute("target", "_blank");
    const perms = screen.getByRole("list", { name: "Permissions to grant" });
    expect(perms).toHaveTextContent("segments.list");
    expect(perms).toHaveTextContent("users.export.segment");
    expect(screen.getByLabelText("REST API key")).toBeInTheDocument();
    expect(status).not.toHaveBeenCalled();
  });

  it("keeps HubSpot's CSV route when it cannot connect: no key fallback", async () => {
    status.mockResolvedValue(providers("hubspot", false));
    renderForm("hubspot");

    expect(
      await screen.findByText("HubSpot can't be connected yet")
    ).toBeInTheDocument();
    expect(screen.queryByText(/connect with a key/i)).toBeNull();
  });

  it("keeps the plain form for a connector with no recipe", () => {
    renderForm("privy");
    expect(
      screen.queryByRole("list", { name: "Permissions to grant" })
    ).toBeNull();
    expect(screen.getByRole("button", { name: "Connect" })).toBeInTheDocument();
  });
});
