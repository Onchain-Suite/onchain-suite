import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import CompanySettingsView from "./company-settings-view";

const { replace, router, nav } = vi.hoisted(() => {
  const replace = vi.fn();
  return {
    replace,
    router: { replace },
    nav: { params: new URLSearchParams() as URLSearchParams | null },
  };
});

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useSearchParams: () => nav.params,
}));

vi.mock("@/settings/components/account/ai-settings-card", () => ({
  AiSettingsCard: () => <div>AI settings card</div>,
}));
vi.mock("@/settings/components/account/branding-card", () => ({
  BrandingCard: () => <div>Branding card</div>,
}));
vi.mock("@/settings/components/account/contracts-card", () => ({
  ContractsCard: () => <div>Contracts card</div>,
}));
vi.mock("@/settings/components/account/holdout-card", () => ({
  HoldoutCard: () => <div>Holdout card</div>,
}));
vi.mock("@/settings/components/account/message-limit-card", () => ({
  MessageLimitCard: () => <div>Message limit card</div>,
}));
vi.mock("@/settings/components/account/nft-enrichment-card", () => ({
  NftEnrichmentCard: () => <div>NFT enrichment card</div>,
}));
vi.mock("@/settings/components/account/profile-completeness-card", () => ({
  ProfileCompletenessCard: () => <div>Profile completeness card</div>,
}));
vi.mock("@/settings/components/account/project-card", () => ({
  ProjectCard: () => <div>Project card</div>,
}));
vi.mock("@/settings/components/account/revenue-events-card", () => ({
  RevenueEventsCard: () => <div>Revenue events card</div>,
}));
vi.mock("@/settings/components/account/sender-identities-card", () => ({
  SenderIdentitiesCard: () => <div>Sender identities card</div>,
}));
vi.mock("@/settings/components/account/smart-sending-card", () => ({
  SmartSendingCard: () => <div>Smart sending card</div>,
}));

const scrollIntoView = vi.fn();
let scrolledIds: string[];

const setSection = (section: string | null) => {
  nav.params = new URLSearchParams(section ? { section } : {});
};

beforeEach(() => {
  replace.mockReset();
  scrollIntoView.mockReset();
  scrolledIds = [];
  scrollIntoView.mockImplementation(function (this: HTMLElement) {
    scrolledIds.push(this.id);
  });
  Element.prototype.scrollIntoView = scrollIntoView;
  setSection(null);
});

describe("CompanySettingsView: layout", () => {
  it("renders every account card in order", () => {
    const { container } = render(<CompanySettingsView />);
    const text = container.textContent ?? "";
    const order = [
      "Profile completeness card",
      "Project card",
      "Contracts card",
      "Revenue events card",
      "NFT enrichment card",
      "Branding card",
      "Sender identities card",
      "Smart sending card",
      "Holdout card",
      "AI settings card",
      "Message limit card",
    ];
    const positions = order.map((label) => text.indexOf(label));
    expect(positions.every((p) => p >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it("anchors the contracts and sender addresses cards by id", () => {
    const { container } = render(<CompanySettingsView />);
    expect(container.querySelector("#contracts")?.textContent).toBe(
      "Contracts card"
    );
    expect(container.querySelector("#sender-addresses")?.textContent).toBe(
      "Sender identities card"
    );
  });

  it("does not scroll or redirect without a section", () => {
    render(<CompanySettingsView />);
    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  });

  it("copes with missing search params", () => {
    nav.params = null;
    render(<CompanySettingsView />);
    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
    expect(screen.getByText("Project card")).toBeTruthy();
  });
});

describe("CompanySettingsView: section deep links", () => {
  it("smooth-scrolls the contracts card into view", () => {
    setSection("contracts");
    render(<CompanySettingsView />);
    expect(scrolledIds).toEqual(["contracts"]);
    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "start",
    });
    expect(replace).not.toHaveBeenCalled();
  });

  it("smooth-scrolls the sender addresses card into view", () => {
    setSection("sender-addresses");
    render(<CompanySettingsView />);
    expect(scrolledIds).toEqual(["sender-addresses"]);
    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "start",
    });
  });

  it("ignores an unknown section", () => {
    setSection("billing");
    render(<CompanySettingsView />);
    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  });

  it("ignores an empty section", () => {
    setSection("");
    render(<CompanySettingsView />);
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it("scrolls again when the section changes, but not on an unrelated re-render", () => {
    setSection("contracts");
    const { rerender } = render(<CompanySettingsView />);
    expect(scrolledIds).toEqual(["contracts"]);

    setSection("contracts");
    rerender(<CompanySettingsView />);
    expect(scrolledIds).toEqual(["contracts"]);

    setSection("sender-addresses");
    rerender(<CompanySettingsView />);
    expect(scrolledIds).toEqual(["contracts", "sender-addresses"]);
  });
});

describe("CompanySettingsView: moved sender verification", () => {
  it("redirects the old sender-verification link to the email channel setup", () => {
    setSection("sender-verification");
    render(<CompanySettingsView />);
    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith(
      "/integrations?tab=channels&channel=email"
    );
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it("redirects once per section change, not on every render", () => {
    setSection("sender-verification");
    const { rerender } = render(<CompanySettingsView />);
    rerender(<CompanySettingsView />);
    expect(replace).toHaveBeenCalledTimes(1);
  });
});
