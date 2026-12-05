import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";

import { Form } from "@/components/ui/form";

import { PRIVATE_ROUTES } from "@/config/app-routes";

import { AudienceStep } from "./audience-step";
import type { List, Segment } from "@/campaigns/types";
import type { CampaignFormData } from "@/campaigns/validations";
import type { NextLinkMockProps } from "@/test/mocks/next-link";

vi.mock("next/link", () => ({
  default: ({ href, children, className }: NextLinkMockProps) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

vi.mock("./audience-selector", () => ({
  AudienceSelector: () => <div data-testid="audience-selector" />,
}));

const mockLists: List[] = [];
const mockSegments: Segment[] = [
  { id: "new-subscribers", name: "New Subscribers", count: 42, starred: true },
];

function Wrapper({ segments = mockSegments }: { segments?: Segment[] }) {
  const form = useForm<CampaignFormData, unknown, CampaignFormData>({
    defaultValues: {
      campaignName: "Test",
      campaignType: "email-blast",
      selectedAudiences: [],
      smartSending: true,
      trackingParameters: true,
      selectedTemplate: "",
      emailSubject: "Subject",
      previewText: "",
      senderName: "Sender",
      senderEmail: "sender@example.com",
      useReplyTo: true,
      replyToEmail: "reply@example.com",
      sendOption: "now",
      timezone: "UTC",
    },
  });

  return (
    <Form {...form}>
      <AudienceStep form={form} lists={mockLists} segments={segments} />
    </Form>
  );
}

function renderStep(props: { segments?: Segment[] } = {}) {
  const client = new QueryClient();
  return render(
    <QueryClientProvider client={client}>
      <Wrapper {...props} />
    </QueryClientProvider>
  );
}

describe("AudienceStep links", () => {
  it("links Segments to the Intelligence tab that actually exists", () => {
    // With no saved segments the Segments tab shows the empty-state CTA whose
    // link is the only cross-link to the segments surface. /intelligence/segments
    // has no route - Segments is a tab on /intelligence - so the link must carry
    // the ?tab= deep link.
    renderStep({ segments: [] });

    // Segments is no longer the default tab (Everyone is first now), so open it.
    fireEvent.click(screen.getByRole("button", { name: "Segments" }));

    const link = screen.getByRole("link", { name: /create one/i });
    expect(link).toHaveAttribute("href", PRIVATE_ROUTES.INTELLIGENCE_SEGMENTS);
    expect(PRIVATE_ROUTES.INTELLIGENCE_SEGMENTS).toContain("tab=segments");
  });

  it("points Smart Sending at the org settings page that now exists", () => {
    // GET/PUT /organization/settings/smart-sending shipped 2026-08-02, so the
    // Smart sending "org setting" link finally has a real destination.
    renderStep();

    const link = screen.getByRole("link", { name: /org setting/i });
    expect(link).toHaveAttribute(
      "href",
      `${PRIVATE_ROUTES.SETTINGS}?tab=account`
    );
  });

  it("does not hardcode a suppression window when the org setting is unavailable", () => {
    // The window is read from the org smart-sending setting; with no value
    // resolved the copy says "in the last window" rather than inventing a number
    // like the old "10 hours" string.
    renderStep();

    expect(screen.queryByText(/\d+\s*hours\b/i)).not.toBeInTheDocument();
    expect(
      screen.getByText(/heard from you in the last\s+window/i)
    ).toBeInTheDocument();
  });

  it("explains the recipient options: segments, lists, tags, contacts or everyone", () => {
    // The step's lead-in describes what a recipient set can be built from - the
    // rebuilt copy lists segments/lists/tags/contacts/everyone instead of the old
    // "Pick individual contacts by email" text.
    renderStep();

    expect(
      screen.getByText(/choose segments, lists, tags, contacts, or everyone/i)
    ).toBeInTheDocument();
  });
});

/**
 * Source invariants for the "Everyone" count.
 *
 * These are the two mistakes the backend breakdown was built to end, and a
 * rendering test cannot see either: both depend on which field of the estimate
 * the component reads, and the component renders a number either way.
 */
describe("the Everyone count reads the right field", () => {
  // The logic moved out of the component into hooks and utils.
  const source = [
    "../../utils/audience-step-estimate.ts",
    "../../utils/audience-step-exclusions.ts",
    "../../utils/audience-step-sync.ts",
    "../../hooks/use-audience-step-sync.ts",
  ]
    .map((file) => readFileSync(join(__dirname, file), "utf8"))
    .join("\n");

  it("reads emailReachable, not totalWallets, for an email campaign", () => {
    // `totalWallets` is every contact in the selection INCLUDING wallet-only
    // ones. One production org has 950 contacts, all carrying the synthetic
    // @wallet.onchainsuite.local placeholder - this row read "Everyone with an
    // email · 950" for an audience that can reach nobody.
    expect(source).toContain("estimateBreakdown?.emailReachable");
  });

  it("sends the internal/team exclusion to the server", () => {
    // The toggle existed for the whole life of the feature while nothing read
    // it, so the exclusion it claimed was not happening. The state is only
    // meaningful if it reaches the audience payload AND the sync deps.
    expect(source).toContain("excludeInternal,");
    expect(source).toContain("inputs.excludeInternal");
    expect(source).toContain("setExcludeInternal");
  });

  it("defaults the exclusion to off", () => {
    // Defaulting to ON would silently withhold mail from every campaign
    // already saved, since those contacts have been receiving it all along.
    expect(source).toContain("useState(false)");
    expect(source).not.toMatch(/excludeInternal[^\n]*useState\(true\)/);
  });

  it("lists every exclusion reason the backend reports", () => {
    // The buckets partition the selection, so the panel can account for the
    // whole gap between "selected" and "will receive this". A reason the panel
    // omits is a contact the sender cannot find.
    for (const reason of [
      "suppressed",
      "unsubscribed",
      "invalidAddress",
      "pendingOptin",
      "quarantined",
    ]) {
      expect(source).toContain(`estimateBreakdown?.${reason}`);
    }
    // The internal row is the policy one: it shows how many carry the tags
    // (counted either way) and renders its state from the stored flag, which
    // is why it reads `internal` rather than the `excludedInternal` bucket.
    expect(source).toContain("estimateBreakdown?.internal");
    expect(source).toContain("estimate.excludeInternal");
  });
});
