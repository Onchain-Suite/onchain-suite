import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import PlanUsage from "./plan-usage";

const org = vi.hoisted(() => ({ id: "org1" as string | null }));
vi.mock("@/lib/utils", async () => {
  const actual = await vi.importActual<Record<string, unknown>>("@/lib/utils");
  return { ...actual, getSelectedOrganizationId: () => org.id };
});
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams("tab=billing"),
}));
const toast = vi.hoisted(() => ({
  message: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));
vi.mock("sonner", () => ({ toast }));
const service = vi.hoisted(() => ({
  getOverview: vi.fn(),
  getUsage: vi.fn(),
  getPlan: vi.fn(),
  getPlanUsage: vi.fn(),
  getSubscription: vi.fn(),
  getPricedUsage: vi.fn(),
  getPaygWallet: vi.fn(),
  billingPortal: vi.fn(),
  checkoutCredits: vi.fn(),
}));
vi.mock("@/billing/billing.service", () => ({ billingService: service }));
// The picker has its own tests; here it only shows which plan the dialog was
// opened for.
vi.mock("@/billing/client", () => ({
  PlanPicker: (props: { currentPlan?: string }) => (
    <p>Picker for {props.currentPlan ?? "no plan"}</p>
  ),
}));

const DATE_OPTIONS = {
  month: "short",
  day: "numeric",
  year: "numeric",
} as const;
const niceDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, DATE_OPTIONS);

const priced = () => ({
  organizationId: "org1",
  plan: { key: "growth", label: "Growth" },
  period: "Dec 2026",
  lines: [],
  enrichment: undefined,
  usageCostUsd: 0,
  planPriceUsd: 99,
  totalUsd: 99,
});

/** A healthy workspace on the Growth plan; tests override one read at a time. */
function happyPath() {
  service.getOverview.mockResolvedValue({});
  service.getUsage.mockResolvedValue({});
  service.getPlan.mockResolvedValue({});
  service.getPlanUsage.mockResolvedValue({
    plan: { key: "growth", label: "Growth", monthlyPrice: 99 },
    meters: { contacts: { used: 1200, limit: 7500 } },
  });
  service.getSubscription.mockResolvedValue({
    hasSubscription: true,
    status: "active",
  });
  service.getPricedUsage.mockResolvedValue(priced());
  service.getPaygWallet.mockResolvedValue({
    balanceUsd: 42.5,
    spendByMeter: [],
    ledger: [],
  });
}

function renderPlanUsage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <PlanUsage />
    </QueryClientProvider>
  );
}

/** What a Plan / Price / Billing / Status tile shows under its label. */
const tile = (label: string) => {
  const clone = (
    screen.getByText(label).nextElementSibling as HTMLElement
  ).cloneNode(true) as HTMLElement;
  // Screen-reader-only text ("No data") is not what a sighted reader sees.
  clone.querySelectorAll(".sr-only").forEach((node) => node.remove());
  return clone.textContent;
};
/** Whether a tile tells screen readers it has no data. */
const tileSaysNoData = (label: string) =>
  (screen.getByText(label).nextElementSibling as HTMLElement).querySelector(
    ".sr-only"
  )?.textContent === "No data";
/** The "used / limit" caption of a usage meter. */
const meter = (label: string) =>
  (screen.getByText(label).parentElement as HTMLElement).textContent;

const settled = async () => {
  await screen.findByText("Total this period");
  await screen.findByText("Usage wallet");
};

describe("PlanUsage", () => {
  const assign = vi.fn();

  beforeEach(() => {
    vi.resetAllMocks();
    org.id = "org1";
    happyPath();
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { origin: "https://app.test", assign },
    });
  });

  describe("frame", () => {
    it("shows its title, description and the never-cut-off promise", async () => {
      renderPlanUsage();
      await settled();
      expect(screen.getByText("Plan & usage")).toBeTruthy();
      expect(
        screen.getByText(
          "Current plan, what's left this cycle, and what happens beyond it"
        )
      ).toBeTruthy();
      expect(
        screen.getByText(
          "Running out never cuts you off. Past the allowance - or past expiry - usage bills from your prepaid wallet at the rates below. Renewal reminders go out 4, 2, 1 days before expiry."
        )
      ).toBeTruthy();
    });

    it("composes the cost breakdown and the usage wallet", async () => {
      renderPlanUsage();
      await settled();
      expect(screen.getByText("This period’s cost")).toBeTruthy();
      expect(screen.getByText("$42.50")).toBeTruthy();
    });

    it("reads each source once, for the selected workspace", async () => {
      renderPlanUsage();
      await settled();
      expect(service.getOverview).toHaveBeenCalledTimes(1);
      expect(service.getUsage).toHaveBeenCalledWith({ period: "month" });
      expect(service.getPlanUsage).toHaveBeenCalledWith("org1");
      expect(service.getSubscription).toHaveBeenCalledWith("org1");
      expect(service.getPricedUsage).toHaveBeenCalledWith("org1", {
        orgId: "org1",
      });
      expect(service.getPaygWallet).toHaveBeenCalledWith("org1", {
        orgId: "org1",
      });
      // The overview names no plan here, so the dedicated plan endpoint is read.
      expect(service.getPlan).toHaveBeenCalledTimes(1);
    });
  });

  describe("plan, price and billing tiles", () => {
    it("shows the workspace's own plan, price and a monthly cycle", async () => {
      renderPlanUsage();
      await settled();
      expect(tile("Plan")).toBe("Growth");
      expect(tile("Price")).toBe("$99.00 / mo");
      expect(tile("Billing")).toBe("Monthly");
    });

    it("names a plan from its key when the label is missing", async () => {
      service.getPlanUsage.mockResolvedValue({
        plan: { key: "pro_plus", monthlyPrice: 249 },
        meters: {},
      });
      renderPlanUsage();
      await settled();
      expect(tile("Plan")).toBe("Pro Plus (legacy)");
    });

    it("capitalizes a plan key it does not know", async () => {
      service.getPlanUsage.mockResolvedValue({
        plan: { key: "enterprise" },
        meters: {},
      });
      renderPlanUsage();
      await settled();
      expect(tile("Plan")).toBe("Enterprise");
    });

    it.each([
      ["payg", "Pay as you go"],
      ["pay_as_you_go", "Pay as you go"],
      ["launch", "Launch"],
      ["free", "Free (legacy)"],
      ["starter", "Starter (legacy)"],
    ])("displays the %s slug as %s", async (key, shown) => {
      service.getPlanUsage.mockResolvedValue({ plan: { key }, meters: {} });
      renderPlanUsage();
      await settled();
      expect(tile("Plan")).toBe(shown);
    });

    it("shows a real $0 base price as $0 / mo, not as unknown", async () => {
      service.getPlanUsage.mockResolvedValue({
        plan: { key: "payg", label: "Pay as you go", monthlyPrice: 0 },
        meters: {},
      });
      service.getOverview.mockResolvedValue({ plan: "growth", price: "99" });
      renderPlanUsage();
      await settled();
      expect(tile("Price")).toBe("$0.00 / mo");
    });

    it("shows an unknown price as a dash", async () => {
      service.getPlanUsage.mockResolvedValue({
        plan: { key: "growth", label: "Growth" },
        meters: {},
      });
      renderPlanUsage();
      await settled();
      expect(tile("Price")).toBe("-");
    });

    it("ignores a non-numeric canonical price and uses the overview's", async () => {
      service.getPlanUsage.mockResolvedValue({
        plan: { key: "growth", label: "Growth", monthlyPrice: "99" },
        meters: {},
      });
      service.getOverview.mockResolvedValue({ price: "$49" });
      renderPlanUsage();
      await settled();
      expect(tile("Price")).toBe("$49.00");
    });

    it("shows a non-numeric backend price as a dash, not as a dollar amount", async () => {
      service.getPlanUsage.mockResolvedValue({
        plan: { key: "growth", label: "Growth" },
        meters: {},
      });
      service.getOverview.mockResolvedValue({ price: "Contact us" });
      renderPlanUsage();
      await settled();
      expect(tile("Price")).toBe("-");
      expect(tileSaysNoData("Price")).toBe(true);
    });

    describe("without a workspace plan", () => {
      beforeEach(() => {
        service.getPlanUsage.mockRejectedValue(new Error("no plan usage"));
      });

      it("falls back to the user-level overview", async () => {
        service.getOverview.mockResolvedValue({
          plan: "launch",
          price: "49",
          billingCycle: "monthly",
        });
        renderPlanUsage();
        await settled();
        expect(tile("Plan")).toBe("Launch");
        expect(tile("Price")).toBe("$49.00 / mo");
        expect(tile("Billing")).toBe("Monthly");
      });

      it("reads a plan object's name, price and interval", async () => {
        service.getOverview.mockResolvedValue({
          plan: { name: "growth", price: 490, interval: "year" },
        });
        renderPlanUsage();
        await settled();
        expect(tile("Plan")).toBe("Growth");
        expect(tile("Price")).toBe("$490.00 / yr");
        expect(tile("Billing")).toBe("Year");
      });

      it("treats annual billing as a yearly price", async () => {
        service.getOverview.mockResolvedValue({
          plan: "pro",
          price: "990",
          billingCycle: "Annual",
        });
        renderPlanUsage();
        await settled();
        expect(tile("Price")).toBe("$990.00 / yr");
        expect(tile("Billing")).toBe("Annual");
      });

      it("keeps a price that already carries its currency and interval", async () => {
        service.getOverview.mockResolvedValue({
          plan: "pro",
          price: "$99 / month",
        });
        renderPlanUsage();
        await settled();
        expect(tile("Price")).toBe("$99.00 / mo");
      });

      it("shows dashes for a price and cycle nobody sent", async () => {
        service.getOverview.mockResolvedValue({ plan: "launch" });
        renderPlanUsage();
        await settled();
        expect(tile("Price")).toBe("-");
        expect(tile("Billing")).toBe("-");
      });

      it("does not ask the plan endpoint when the overview already names the plan", async () => {
        service.getOverview.mockResolvedValue({ plan: "launch" });
        renderPlanUsage();
        await settled();
        expect(service.getPlan).not.toHaveBeenCalled();
      });

      it("asks the plan endpoint when the overview cannot name the plan", async () => {
        service.getOverview.mockResolvedValue({});
        service.getPlan.mockResolvedValue({
          plan: { name: "Growth", price: "$79" },
        });
        renderPlanUsage();
        await settled();
        await waitFor(() => {
          expect(tile("Plan")).toBe("Growth");
        });
        expect(service.getPlan).toHaveBeenCalledTimes(1);
        expect(tile("Price")).toBe("$79.00");
      });

      it("reads the plan endpoint's current plan when it has no plan field", async () => {
        service.getOverview.mockResolvedValue({ plan: {} });
        service.getPlan.mockResolvedValue({
          currentPlan: { slug: "pro", price: "99" },
        });
        renderPlanUsage();
        await settled();
        await waitFor(() => {
          expect(tile("Plan")).toBe("Pro");
        });
        expect(tile("Price")).toBe("$99.00");
      });

      it("shows an unknown plan as a dash, never as Pay as you go", async () => {
        renderPlanUsage();
        await settled();
        await waitFor(() => {
          expect(tile("Plan")).toBe("-");
        });
        expect(tileSaysNoData("Plan")).toBe(true);
        expect(screen.queryByText("Pay as you go")).toBeNull();
      });

      it("shows the Free plan notice when billing is not available", async () => {
        service.getOverview.mockRejectedValue(
          new Error("Billing is not available for this account")
        );
        service.getPlan.mockRejectedValue(new Error("nope"));
        renderPlanUsage();
        await settled();
        await waitFor(() => {
          expect(tile("Plan")).toBe("Free (legacy)");
        });
        expect(
          screen.getByText(
            "You're on the Free plan. Upgrade to unlock usage tracking."
          )
        ).toBeTruthy();
      });
    });

    it("shows an ellipsis for the plan while the reads are in flight", async () => {
      service.getOverview.mockReturnValue(new Promise(() => {}));
      service.getPlanUsage.mockReturnValue(new Promise(() => {}));
      renderPlanUsage();
      expect(tile("Plan")).toBe("…");
      expect(tile("Price")).toBe("-");
      expect(tile("Billing")).toBe("-");
      expect(tile("Status")).toBe("-");
    });

    it("makes no workspace requests when no workspace is selected, and uses the overview", async () => {
      org.id = null;
      service.getOverview.mockResolvedValue({ plan: "launch", price: "49" });
      renderPlanUsage();
      await waitFor(() => {
        expect(tile("Plan")).toBe("Launch");
      });
      expect(tile("Price")).toBe("$49.00");
      expect(service.getPlanUsage).not.toHaveBeenCalled();
      expect(service.getSubscription).not.toHaveBeenCalled();
      expect(service.getPricedUsage).not.toHaveBeenCalled();
      expect(service.getPaygWallet).not.toHaveBeenCalled();
    });
  });

  describe("status tile", () => {
    it("shows an active subscription as Active", async () => {
      renderPlanUsage();
      await settled();
      expect(tile("Status")).toBe("Active");
    });

    it("shows a scheduled cancel with the date it ends", async () => {
      service.getSubscription.mockResolvedValue({
        hasSubscription: true,
        status: "active",
        cancelAtPeriodEnd: true,
        currentPeriodEnd: "2026-12-25T12:00:00.000Z",
      });
      renderPlanUsage();
      await settled();
      await waitFor(() => {
        expect(tile("Status")).toBe(
          `CancelingEnds ${niceDate("2026-12-25T12:00:00.000Z")}`
        );
      });
    });

    it("shows past due, unpaid and canceled subscriptions", async () => {
      for (const [status, label] of [
        ["past_due", "Past due"],
        ["unpaid", "Unpaid"],
        ["canceled", "Canceled"],
      ]) {
        service.getSubscription.mockResolvedValue({
          hasSubscription: true,
          status,
        });
        const view = renderPlanUsage();
        await settled();
        await waitFor(() => {
          expect(tile("Status")).toBe(label);
        });
        view.unmount();
      }
    });

    it("falls back to the legacy status when there is no subscription", async () => {
      service.getSubscription.mockResolvedValue({ hasSubscription: false });
      service.getOverview.mockResolvedValue({ status: "active" });
      renderPlanUsage();
      await settled();
      expect(tile("Status")).toBe("Active");
    });

    it("falls back to the legacy status when the subscription read fails", async () => {
      service.getSubscription.mockRejectedValue(new Error("404"));
      service.getOverview.mockResolvedValue({ status: "past_due" });
      renderPlanUsage();
      await settled();
      expect(tile("Status")).toBe("Past due");
    });

    it("shows a dash when no status is known anywhere", async () => {
      service.getSubscription.mockResolvedValue({ hasSubscription: false });
      renderPlanUsage();
      await settled();
      expect(tile("Status")).toBe("-");
    });
  });

  describe("usage meters", () => {
    it("shows the workspace's meters as used out of limit", async () => {
      service.getPlanUsage.mockResolvedValue({
        plan: { key: "growth", label: "Growth", monthlyPrice: 99 },
        meters: {
          contacts: { used: 1200, limit: 7500 },
          emailsPerMonth: { used: 0, limit: 50000 },
          seats: { used: 3, limit: -1 },
        },
      });
      renderPlanUsage();
      await settled();
      expect(meter("Contacts")).toBe("Contacts1,200 / 7,500");
      expect(meter("Emails this month")).toBe("Emails this month0 / 50,000");
      expect(meter("Seats")).toBe("Seats3 / Unlimited");
    });

    it("lists meters in the page's order, skipping ones the plan does not include", async () => {
      service.getPlanUsage.mockResolvedValue({
        plan: { key: "growth", label: "Growth" },
        meters: {
          seats: { used: 1, limit: 3 },
          contacts: { used: 5, limit: 10 },
          apiKeys: { used: 0, limit: 0 },
        },
      });
      renderPlanUsage();
      await settled();
      expect(screen.getByText("Contacts")).toBeTruthy();
      expect(screen.getByText("Seats")).toBeTruthy();
      expect(screen.queryByText("API keys")).toBeNull();
      const labels = ["Contacts", "Seats"].map((l) => screen.getByText(l));
      expect(
        labels[0].compareDocumentPosition(labels[1]) &
          Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
    });

    it("reads the older on-chain meter name", async () => {
      service.getPlanUsage.mockResolvedValue({
        plan: { key: "growth", label: "Growth" },
        meters: { goldrushCredits: { used: 10, limit: 100 } },
      });
      renderPlanUsage();
      await settled();
      expect(meter("Onchain credits")).toBe("Onchain credits10 / 100");
    });

    it("uses the older usage endpoint when the workspace has no meters", async () => {
      service.getPlanUsage.mockResolvedValue({
        plan: { key: "growth", label: "Growth" },
        meters: {},
      });
      service.getUsage.mockResolvedValue({
        emailsSent: 300,
        contacts: 40,
        limits: { emailLimit: 1000, contactLimit: 500 },
      });
      renderPlanUsage();
      await settled();
      expect(meter("Emails sent")).toBe("Emails sent300 / 1,000");
      expect(meter("Contacts")).toBe("Contacts40 / 500");
    });

    it("shows a notice when there are no meters to show", async () => {
      service.getPlanUsage.mockResolvedValue({
        plan: { key: "growth", label: "Growth" },
        meters: {},
      });
      renderPlanUsage();
      await settled();
      expect(
        screen.getByText("No usage metrics for this billing period yet.")
      ).toBeTruthy();
    });

    it("shows a failure notice when the usage reads fail and there are no meters", async () => {
      service.getPlanUsage.mockRejectedValue(new Error("down"));
      service.getUsage.mockRejectedValue(new Error("down"));
      renderPlanUsage();
      await settled();
      expect(screen.getByText("Failed to load billing usage.")).toBeTruthy();
    });

    it("keeps meters that loaded when the older endpoint fails", async () => {
      service.getUsage.mockRejectedValue(new Error("down"));
      renderPlanUsage();
      await settled();
      expect(meter("Contacts")).toBe("Contacts1,200 / 7,500");
      expect(screen.queryByText("Failed to load billing usage.")).toBeNull();
    });

    it("shows no meter or notice while still loading", () => {
      service.getUsage.mockReturnValue(new Promise(() => {}));
      renderPlanUsage();
      expect(screen.queryByText("Contacts")).toBeNull();
      expect(screen.queryByText(/No usage metrics/)).toBeNull();
      expect(screen.queryByText(/Failed to load billing usage/)).toBeNull();
    });
  });

  describe("change plan", () => {
    it("opens the picker for the plan shown on the page", async () => {
      renderPlanUsage();
      await settled();
      fireEvent.click(screen.getByRole("button", { name: "Change plan" }));
      expect(await screen.findByText("Picker for Growth")).toBeTruthy();
    });

    it("opens the picker with no purchase started", async () => {
      renderPlanUsage();
      await settled();
      fireEvent.click(screen.getByRole("button", { name: "Change plan" }));
      await screen.findByRole("dialog");
      expect(service.billingPortal).not.toHaveBeenCalled();
      expect(service.checkoutCredits).not.toHaveBeenCalled();
    });
  });

  describe("manage billing", () => {
    it("sends the browser to the billing portal", async () => {
      service.billingPortal.mockResolvedValue({
        url: "https://billing.stripe.com/p/session/x",
      });
      renderPlanUsage();
      await settled();
      fireEvent.click(screen.getByRole("button", { name: "Manage billing" }));
      await waitFor(() => {
        expect(assign).toHaveBeenCalledWith(
          "https://billing.stripe.com/p/session/x"
        );
      });
      expect(service.billingPortal).toHaveBeenCalledTimes(1);
      expect(service.billingPortal).toHaveBeenCalledWith();
      expect(toast.error).not.toHaveBeenCalled();
    });

    it("disables the button while opening, so a double click opens one session", async () => {
      let answer!: (v: { url: string }) => void;
      service.billingPortal.mockReturnValue(
        new Promise((resolve) => {
          answer = resolve;
        })
      );
      renderPlanUsage();
      await settled();
      const button = screen.getByRole("button", { name: "Manage billing" });
      fireEvent.click(button);
      fireEvent.click(button);
      const busy = await screen.findByRole("button", { name: "Opening…" });
      expect((busy as HTMLButtonElement).disabled).toBe(true);
      fireEvent.click(busy);
      expect(service.billingPortal).toHaveBeenCalledTimes(1);
      await act(async () => answer({ url: "https://billing.stripe.com/x" }));
      expect(assign).toHaveBeenCalledTimes(1);
      expect(
        (
          await screen.findByRole("button", { name: "Manage billing" })
        ).hasAttribute("disabled")
      ).toBe(false);
    });

    it("tells the user when no portal link came back, and allows another try", async () => {
      service.billingPortal.mockResolvedValue({});
      renderPlanUsage();
      await settled();
      fireEvent.click(screen.getByRole("button", { name: "Manage billing" }));
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith(
          "Couldn't open billing management. Please try again."
        );
      });
      expect(assign).not.toHaveBeenCalled();
      const again = await screen.findByRole("button", {
        name: "Manage billing",
      });
      expect(again.hasAttribute("disabled")).toBe(false);
    });

    it("shows the error's message when opening the portal is rejected", async () => {
      service.billingPortal.mockRejectedValue(new Error("No customer yet"));
      renderPlanUsage();
      await settled();
      fireEvent.click(screen.getByRole("button", { name: "Manage billing" }));
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith("No customer yet");
      });
      expect(toast.error).toHaveBeenCalledTimes(1);
      expect(assign).not.toHaveBeenCalled();
    });

    it("uses a generic message when the rejection is not an Error", async () => {
      service.billingPortal.mockRejectedValue("nope");
      renderPlanUsage();
      await settled();
      fireEvent.click(screen.getByRole("button", { name: "Manage billing" }));
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith(
          "Couldn't open billing management."
        );
      });
    });

    it("does not touch the wallet or the plan reads", async () => {
      service.billingPortal.mockResolvedValue({ url: "https://x.test" });
      renderPlanUsage();
      await settled();
      fireEvent.click(screen.getByRole("button", { name: "Manage billing" }));
      await waitFor(() => {
        expect(assign).toHaveBeenCalled();
      });
      expect(service.checkoutCredits).not.toHaveBeenCalled();
      expect(service.getPaygWallet).toHaveBeenCalledTimes(1);
    });
  });

  describe("usage wallet inside the page", () => {
    it("is told the page's plan name, so a subscription plan shows the overage copy", async () => {
      renderPlanUsage();
      await settled();
      expect(
        within(document.body).getByText(
          "When your monthly plan allowance runs out, usage continues from this wallet at pay-as-you-go rates instead of stopping."
        )
      ).toBeTruthy();
    });

    it("shows a pay-as-you-go workspace the usage-based copy", async () => {
      service.getPlanUsage.mockResolvedValue({
        plan: { key: "payg", label: "Pay as you go", monthlyPrice: 0 },
        meters: {},
      });
      renderPlanUsage();
      await settled();
      expect(tile("Plan")).toBe("Pay as you go");
      expect(screen.getByText(/Your plan is usage-based/)).toBeTruthy();
      expect(
        screen.queryByText(/When your monthly plan allowance runs out/)
      ).toBeNull();
    });
  });
});
