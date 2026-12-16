import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SourceDirectory } from "./source-directory";
import type { AppRecipe } from "@/integrations/types/app-recipe";

vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({ organizationId: "org_1" }),
}));
vi.mock("@/integrations/hooks/use-source-status", () => ({
  useSourceStatus: () => () => "available",
}));
const appStatus = vi.hoisted(() => ({ connected: new Set<string>() }));
vi.mock("@/integrations/hooks/use-app-status", () => ({
  useAppStatus: () => (r: AppRecipe) =>
    r.status !== "live"
      ? "soon"
      : appStatus.connected.has(r.id)
        ? "connected"
        : "available",
}));
vi.mock("@/audience/client", () => ({ ImportContractsDialog: () => null }));
vi.mock("@/settings", () => ({
  projectSettingsQueries: {
    detail: (orgId: string) => ({ queryKey: ["settings", orgId] }),
  },
}));
vi.mock("./connect-source-dialog", () => ({
  ConnectSourceDialog: () => null,
}));
// The dialog's own behaviour is tested in connect-app-dialog.test.tsx; here
// it only has to say which app the directory opened.
vi.mock("../apps/connect-app-dialog", () => ({
  ConnectAppDialog: ({ recipe }: { recipe: AppRecipe | null }) =>
    recipe ? <div role="dialog" aria-label={`Dialog ${recipe.name}`} /> : null,
}));

function renderDirectory(props: { reopenApp?: string | null } = {}) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <SourceDirectory {...props} />
    </QueryClientProvider>
  );
}

const section = (name: string) =>
  screen.getByRole("heading", { name }).closest("section") as HTMLElement;

describe("SourceDirectory with apps", () => {
  beforeEach(() => {
    appStatus.connected = new Set();
  });

  it("lists Lead capture and Apps as categories, with counts", () => {
    renderDirectory();
    const rail = screen.getByRole("navigation", { name: "Source categories" });
    expect(
      within(rail).getByRole("button", { name: /Lead capture\s*5/ })
    ).toBeInTheDocument();
    expect(
      within(rail).getByRole("button", { name: /Commerce and CRM\s*3/ })
    ).toBeInTheDocument();
    expect(
      within(rail).getByRole("button", { name: /^Apps\s*3$/ })
    ).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: "Apps" })).toBeNull();
  });

  it("renders the apps as cards in their groups", () => {
    appStatus.connected = new Set(["slack"]);
    renderDirectory();
    const apps = section("Apps");
    for (const name of ["Slack", "Canva", "Figma"]) {
      expect(
        within(apps).getByRole("button", { name: new RegExp(`^${name}`) })
      ).toBeInTheDocument();
    }
    expect(
      within(apps).getByRole("button", { name: /^Slack/ })
    ).toHaveAccessibleName(expect.stringContaining("Connected"));
    const lead = section("Lead capture");
    expect(
      within(lead).getByRole("button", { name: /^Google Lead Ads/ })
    ).toBeInTheDocument();
    // Meta Lead Ads and Calendly went live on 2026-12-15; WordPress waits.
    for (const name of ["Meta Lead Ads", "Calendly"]) {
      expect(
        within(lead).getByRole("button", { name: new RegExp(`^${name}`) })
      ).not.toHaveAccessibleName(expect.stringContaining("Soon"));
    }
    expect(
      within(lead).getByRole("button", { name: /^WordPress/ })
    ).toHaveAccessibleName(expect.stringContaining("Soon"));
    const commerce = section("Commerce and CRM");
    for (const name of ["Shopify", "WooCommerce", "Zoho CRM"]) {
      // Live since 2026-12-15: a card to connect, no longer "Soon".
      expect(
        within(commerce).getByRole("button", { name: new RegExp(`^${name}`) })
      ).not.toHaveAccessibleName(expect.stringContaining("Soon"));
    }
  });

  it("filters to an app group from the rail", () => {
    renderDirectory();
    fireEvent.click(screen.getByRole("button", { name: /^Apps\s*3$/ }));
    expect(screen.getByRole("heading", { name: "Apps" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Pipes" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Lead capture" })).toBeNull();
    expect(
      screen.queryByRole("heading", { name: "Commerce and CRM" })
    ).toBeNull();
  });

  it("opens the app's own dialog from its card", async () => {
    renderDirectory();
    fireEvent.click(
      within(section("Apps")).getByRole("button", { name: /^Canva/ })
    );
    expect(
      await screen.findByRole("dialog", { name: "Dialog Canva" })
    ).toBeInTheDocument();
  });

  it("finds apps from the search box", () => {
    renderDirectory();
    fireEvent.change(screen.getByRole("textbox", { name: "Search sources" }), {
      target: { value: "figma" },
    });
    expect(
      screen.getByRole("heading", { name: "1 source" })
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Figma/ })).toBeInTheDocument();
  });

  it("opens the app a deep link or OAuth return names", async () => {
    renderDirectory({ reopenApp: "slack" });
    expect(
      await screen.findByRole("dialog", { name: "Dialog Slack" })
    ).toBeInTheDocument();
  });
});
