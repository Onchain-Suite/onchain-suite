import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ConnectAppDialog } from "./connect-app-dialog";
import { appRecipeFor } from "@/integrations/data/recipes/app-recipes";
import type * as OauthServiceModule from "@/integrations/oauth.service";
import { slackService } from "@/integrations/slack.service";
import type { AppRecipe } from "@/integrations/types/app-recipe";
import { ConnectionsError } from "@/integrations/utils/connection-errors";

vi.mock("@/integrations/slack.service", () => ({
  slackService: {
    alerts: vi.fn(),
    channels: vi.fn(),
    saveAlerts: vi.fn(),
    test: vi.fn(),
  },
}));
const connection = vi.hoisted(() => ({
  current: null as null | { connector: string; config: object },
}));
vi.mock("@/integrations/hooks/use-connections", () => ({
  useConnection: () => ({
    organizationId: "org_1",
    connection: connection.current,
    canManage: true,
    isLoading: false,
  }),
  useConnectionMutations: () => ({
    remove: { mutate: vi.fn(), isPending: false },
  }),
}));
vi.mock("@/integrations/oauth.service", async (importOriginal) => {
  const actual = await importOriginal<typeof OauthServiceModule>();
  return {
    oauthService: { ...actual.oauthService, status: vi.fn(async () => null) },
  };
});
vi.mock("@/hooks/client/use-my-org-role", () => ({
  useMyOrgRole: () => ({ role: "OWNER", loading: false }),
}));

const svc = vi.mocked(slackService);
const recipe = (id: string) => appRecipeFor(id) as AppRecipe;

/** No real app is coming soon any more (WordPress and Acuity went live on
 *  2026-12-15), so the coming-soon dialog is checked on a made-up one. */
const SOON: AppRecipe = {
  id: "future-app",
  name: "Future App",
  status: "coming-soon",
  domain: "example.com",
  category: "lead-capture",
  mode: "oauth",
  gives: "Contacts from a future app.",
  whatWeRead: [],
  whatWeWrite: [],
  whoShouldConnect: "",
  supportsSetup: false,
};

function renderDialog(id: string | AppRecipe) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <ConnectAppDialog
        recipe={typeof id === "string" ? recipe(id) : id}
        onOpenChange={() => {}}
      />
    </QueryClientProvider>
  );
}

describe("ConnectAppDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    connection.current = null;
  });

  it("offers no connect for a coming-soon app", () => {
    renderDialog(SOON);
    expect(screen.getByText("Coming soon")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Connect/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Connect/ })).toBeNull();
    expect(
      screen.getByRole("button", { name: "Ask for Future App" })
    ).toBeInTheDocument();
  });

  it("sends Slack's consent back to Sources", async () => {
    renderDialog("slack");
    const link = await screen.findByRole("link", { name: "Connect Slack" });
    expect(link.getAttribute("href")).toContain(
      `returnTo=${encodeURIComponent("/integrations?tab=sources")}`
    );
    expect(
      screen.getAllByText(/only in the channels you pick/).length
    ).toBeGreaterThan(0);
  });

  it("is quietly not available when the Slack routes are missing", async () => {
    connection.current = { connector: "slack", config: { label: "Acme" } };
    svc.alerts.mockRejectedValue(
      new ConnectionsError("missing", "NOT_DEPLOYED", 404)
    );
    svc.channels.mockResolvedValue([]);
    renderDialog("slack");
    expect(await screen.findByText(/Not available yet/)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
