import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  OauthConnectPanel,
  type OauthConnectPanelProps,
} from "./oauth-connect-panel";
import { connectorFor } from "@/integrations/data/connectors";
import type * as OauthServiceModule from "@/integrations/oauth.service";
import { oauthService } from "@/integrations/oauth.service";
import type { ConnectorDef } from "@/integrations/types/connectors";

vi.mock("@/integrations/oauth.service", async (importOriginal) => {
  const actual = await importOriginal<typeof OauthServiceModule>();
  return {
    oauthService: { ...actual.oauthService, status: vi.fn() },
  };
});

const role = vi.hoisted(() => ({ current: "ADMIN" as string | null }));
vi.mock("@/hooks/client/use-my-org-role", () => ({
  useMyOrgRole: () => ({ role: role.current, loading: false }),
}));

const status = vi.mocked(oauthService.status);
const def = (id: string) => connectorFor(id) as ConnectorDef;

const providers = (available: boolean) => ({
  providers: (
    ["hubspot", "salesforce", "intercom", "slack", "canva", "figma"] as const
  ).map((connector) => ({ connector, available, redirectUri: "" })),
});

function renderPanel(id: string, onCancel?: () => void) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <OauthConnectPanel def={def(id)} orgId="org_1" onCancel={onCancel} />
    </QueryClientProvider>
  );
}

function renderApp(
  id: string,
  label: string,
  extra: Pick<OauthConnectPanelProps, "returnTo" | "onBeforeLeave"> = {}
) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <OauthConnectPanel def={{ id, label }} orgId="org_1" {...extra} />
    </QueryClientProvider>
  );
}

const connectLink = (name: string) =>
  screen.findByRole("link", { name: `Connect ${name}` });

describe("OauthConnectPanel", () => {
  beforeEach(() => {
    status.mockReset();
    role.current = "ADMIN";
  });

  it("asks a member to find an owner or admin, with no button", async () => {
    role.current = "MEMBER";
    status.mockResolvedValue(providers(true));
    renderPanel("hubspot");

    expect(
      await screen.findByText(
        "Ask a workspace owner or admin to connect HubSpot."
      )
    ).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("shows a skeleton while it checks the provider", () => {
    status.mockReturnValue(new Promise(() => {}));
    renderPanel("hubspot");

    expect(
      screen.getByRole("status", {
        name: "Checking whether HubSpot can connect",
      })
    ).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("offers the hand-off, who should approve it and what we read", async () => {
    status.mockResolvedValue(providers(true));
    renderPanel("hubspot");

    const link = await connectLink("HubSpot");
    expect(link).toHaveAttribute(
      "href",
      "/api/v1/organization/integrations/oauth/hubspot/authorize?orgId=org_1"
    );
    expect(
      screen.getByText(/sign in at HubSpot, approve access, and come back/)
    ).toBeInTheDocument();
    expect(screen.getByText(/Super Admin/)).toBeInTheDocument();
    expect(screen.getByText("Contacts and lists.")).toBeInTheDocument();
    expect(screen.queryByLabelText("This is a sandbox org")).toBeNull();
  });

  it("goes pending on the first click so a second does nothing", async () => {
    status.mockResolvedValue(providers(true));
    renderPanel("intercom");

    const link = await connectLink("Intercom");
    // jsdom does not navigate; stop it trying so the test stays quiet.
    link.addEventListener("click", (e) => e.preventDefault());
    fireEvent.click(link);

    const pending = screen.getByRole("link", { name: "Opening Intercom…" });
    expect(pending).toHaveAttribute("aria-disabled", "true");
    const second = new MouseEvent("click", { bubbles: true, cancelable: true });
    pending.dispatchEvent(second);
    expect(second.defaultPrevented).toBe(true);
  });

  it("adds sandbox=1 for a Salesforce sandbox org", async () => {
    status.mockResolvedValue(providers(true));
    renderPanel("salesforce");

    const link = await connectLink("Salesforce");
    expect(link.getAttribute("href")).not.toContain("sandbox");
    expect(screen.getByText(/Professional with the API add-on/)).toBeTruthy();

    fireEvent.click(screen.getByLabelText("This is a sandbox org"));
    expect(
      screen.getByRole("link", { name: "Connect Salesforce" })
    ).toHaveAttribute(
      "href",
      "/api/v1/organization/integrations/oauth/salesforce/authorize?orgId=org_1&sandbox=1"
    );
  });

  it("has no dead button when the provider isn't set up: CSV instead", async () => {
    status.mockResolvedValue(providers(false));
    const onCancel = vi.fn();
    renderPanel("hubspot", onCancel);

    expect(
      await screen.findByText("HubSpot can't be connected yet")
    ).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Connect HubSpot/ })).toBeNull();
    expect(screen.getByRole("link", { name: "Import a CSV" })).toHaveAttribute(
      "href",
      "/audience/import-export"
    );
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalled();
  });

  it("keeps the link working on a server without the status route", async () => {
    status.mockResolvedValue(null);
    renderPanel("hubspot");

    expect(await connectLink("HubSpot")).toHaveAttribute(
      "href",
      expect.stringContaining("/oauth/hubspot/authorize")
    );
  });

  it("keeps the link working when the status read fails", async () => {
    status.mockRejectedValue(new Error("boom"));
    renderPanel("salesforce");

    expect(await connectLink("Salesforce")).toBeInTheDocument();
  });

  it("says what an app writes and returns to where it started", async () => {
    status.mockResolvedValue(providers(true));
    renderApp("slack", "Slack", { returnTo: "/integrations?tab=apps" });

    const link = await connectLink("Slack");
    expect(link.getAttribute("href")).toContain(
      "returnTo=%2Fintegrations%3Ftab%3Dapps"
    );
    expect(screen.getByText("What we do there")).toBeInTheDocument();
    expect(screen.queryByText(/We only read from Slack/)).toBeNull();
  });

  it("is quietly not available for an app with no OAuth app: no CSV", async () => {
    status.mockResolvedValue(providers(false));
    renderApp("canva", "Canva");

    expect(await screen.findByText("Not available yet")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Import a CSV" })).toBeNull();
    expect(screen.queryByRole("link", { name: /Connect Canva/ })).toBeNull();
  });

  it("saves before leaving, and stays when the save fails", async () => {
    status.mockResolvedValue(providers(true));
    const onBeforeLeave = vi.fn(async () => false);
    renderApp("figma", "Figma", { onBeforeLeave });

    fireEvent.click(await connectLink("Figma"));
    expect(onBeforeLeave).toHaveBeenCalledTimes(1);
    expect(await connectLink("Figma")).not.toHaveAttribute("aria-disabled");
  });
});
