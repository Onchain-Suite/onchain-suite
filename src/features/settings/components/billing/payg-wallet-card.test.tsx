import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PaygWalletCard } from "./payg-wallet-card";

const org = vi.hoisted(() => ({ id: "org1" as string | null }));
vi.mock("@/lib/utils", async () => {
  const actual = await vi.importActual<Record<string, unknown>>("@/lib/utils");
  return { ...actual, getSelectedOrganizationId: () => org.id };
});
const nav = vi.hoisted(() => ({ params: new URLSearchParams() }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => nav.params,
}));
const toast = vi.hoisted(() => ({
  message: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));
vi.mock("sonner", () => ({ toast }));
const service = vi.hoisted(() => ({
  getPaygWallet: vi.fn(),
  checkoutCredits: vi.fn(),
}));
vi.mock("@/billing/billing.service", () => ({ billingService: service }));

const PAYG_COPY =
  "Your plan is usage-based - sends, on-chain reads, and AI are metered from this balance ($1/1k messages · $10/10k on-chain · $6/1k AI).";
const SUBSCRIPTION_COPY =
  "When your monthly plan allowance runs out, usage continues from this wallet at pay-as-you-go rates instead of stopping.";
const LOW_BALANCE = "Balance is low - top up to keep sends and AI running.";
const AMOUNT_ERROR = "Enter an amount between $10 and $1,000";

const wallet = (over: Record<string, unknown> = {}) => ({
  balanceUsd: 42.5,
  spendByMeter: [],
  ledger: [],
  ...over,
});

let client: QueryClient;
function renderCard(planKey = "Growth", query = "tab=billing") {
  nav.params = new URLSearchParams(query);
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <PaygWalletCard planKey={planKey} />
    </QueryClientProvider>
  );
}

const loaded = () => screen.findByText("Usage wallet");
const openTopUp = async () => {
  fireEvent.click(await screen.findByRole("button", { name: "Top up" }));
  return screen.findByRole("dialog");
};
const amountInput = () =>
  screen.getByLabelText("Amount (USD, $10–$1,000)") as HTMLInputElement;
const continueButton = () =>
  screen.getByRole("button", { name: /Continue to checkout|Starting…/ });

/** A promise the test settles by hand. */
function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("PaygWalletCard", () => {
  const assign = vi.fn();
  const replace = vi.fn();
  const close = vi.fn();
  let open: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.clearAllMocks();
    org.id = "org1";
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { origin: "https://app.test", assign },
    });
    open = vi
      .spyOn(window, "open")
      .mockImplementation(
        () => ({ opener: {}, location: { replace }, close }) as never
      );
  });

  afterEach(() => {
    open.mockRestore();
  });

  describe("loading, error and empty", () => {
    it("shows only a placeholder, with no balance or top up, while loading", () => {
      service.getPaygWallet.mockReturnValue(new Promise(() => {}));
      renderCard();
      expect(screen.queryByText("Usage wallet")).toBeNull();
      expect(screen.queryByRole("button", { name: "Top up" })).toBeNull();
      expect(screen.queryByText("-")).toBeNull();
      expect(screen.queryByText("$0.00")).toBeNull();
    });

    it("loads the selected workspace's wallet", async () => {
      service.getPaygWallet.mockResolvedValue(wallet());
      renderCard();
      await loaded();
      expect(service.getPaygWallet).toHaveBeenCalledTimes(1);
      expect(service.getPaygWallet).toHaveBeenCalledWith("org1", {
        orgId: "org1",
      });
    });

    it("says the balance could not load and offers a retry, with no balance", async () => {
      service.getPaygWallet.mockRejectedValue(new Error("down"));
      renderCard();
      expect(
        await screen.findByText("Couldn't load your usage wallet balance.")
      ).toBeTruthy();
      expect(screen.getByText("Usage wallet")).toBeTruthy();
      expect(screen.getByRole("button", { name: "Retry" })).toBeTruthy();
      expect(screen.queryByRole("button", { name: "Top up" })).toBeNull();
      expect(screen.queryByText("$0.00")).toBeNull();
    });

    it("does not retry on its own after a failure", async () => {
      service.getPaygWallet.mockRejectedValue(new Error("down"));
      renderCard();
      await screen.findByText("Couldn't load your usage wallet balance.");
      expect(service.getPaygWallet).toHaveBeenCalledTimes(1);
    });

    it("retries on demand, falling back to the placeholder until the wallet arrives", async () => {
      service.getPaygWallet.mockRejectedValueOnce(new Error("down"));
      renderCard();
      const retry = deferred<ReturnType<typeof wallet>>();
      service.getPaygWallet.mockReturnValueOnce(retry.promise);
      fireEvent.click(await screen.findByRole("button", { name: "Retry" }));
      await waitFor(() => {
        expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
      });
      expect(service.getPaygWallet).toHaveBeenCalledTimes(2);
      expect(screen.queryByText("Usage wallet")).toBeNull();
      await act(async () => retry.resolve(wallet()));
      expect(await screen.findByText("$42.50")).toBeTruthy();
      expect(service.getPaygWallet).toHaveBeenCalledTimes(2);
    });

    it("keeps offering a retry when the retry fails too", async () => {
      service.getPaygWallet.mockRejectedValue(new Error("down"));
      renderCard();
      fireEvent.click(await screen.findByRole("button", { name: "Retry" }));
      await waitFor(() => {
        expect(service.getPaygWallet).toHaveBeenCalledTimes(2);
      });
      expect(await screen.findByRole("button", { name: "Retry" })).toBeTruthy();
    });

    it("renders nothing when the endpoint has no wallet for the workspace", async () => {
      service.getPaygWallet.mockResolvedValue(null);
      const { container } = renderCard();
      await waitFor(() => {
        expect(service.getPaygWallet).toHaveBeenCalled();
      });
      await waitFor(() => {
        expect(container.textContent).toBe("");
      });
    });

    it("renders nothing and makes no request when no workspace is selected", async () => {
      org.id = null;
      const { container } = renderCard();
      await Promise.resolve();
      expect(container.textContent).toBe("");
      expect(service.getPaygWallet).not.toHaveBeenCalled();
    });
  });

  describe("balance", () => {
    it("formats the balance as USD to the cent with separators", async () => {
      service.getPaygWallet.mockResolvedValue(wallet({ balanceUsd: 1234.5 }));
      renderCard();
      expect(await screen.findByText("$1,234.50")).toBeTruthy();
      expect(screen.queryByText(LOW_BALANCE)).toBeNull();
    });

    it("rounds the balance to cents", async () => {
      service.getPaygWallet.mockResolvedValue(wallet({ balanceUsd: 10.004 }));
      renderCard();
      expect(await screen.findByText("$10.00")).toBeTruthy();
    });

    it("shows an unknown balance as a dash with No data for screen readers", async () => {
      service.getPaygWallet.mockResolvedValue(wallet({ balanceUsd: null }));
      renderCard();
      await loaded();
      expect(screen.getByText("-").getAttribute("aria-hidden")).toBe("true");
      expect(screen.getByText("No data").className).toContain("sr-only");
      expect(screen.queryByText("$0.00")).toBeNull();
    });

    it("does not warn about a low balance when the balance is unknown", async () => {
      service.getPaygWallet.mockResolvedValue(wallet({ balanceUsd: null }));
      renderCard();
      await loaded();
      expect(screen.queryByText(LOW_BALANCE)).toBeNull();
    });

    it("keeps a real zero balance as $0.00 and warns that it is low", async () => {
      service.getPaygWallet.mockResolvedValue(wallet({ balanceUsd: 0 }));
      renderCard();
      expect(await screen.findByText("$0.00")).toBeTruthy();
      expect(screen.queryByText("No data")).toBeNull();
      expect(screen.getByText(LOW_BALANCE)).toBeTruthy();
    });

    it("warns below one dollar and stops warning at exactly one dollar", async () => {
      service.getPaygWallet.mockResolvedValue(wallet({ balanceUsd: 0.99 }));
      const first = renderCard();
      expect(await screen.findByText("$0.99")).toBeTruthy();
      expect(screen.getByText(LOW_BALANCE)).toBeTruthy();
      first.unmount();

      service.getPaygWallet.mockResolvedValue(wallet({ balanceUsd: 1 }));
      renderCard();
      expect(await screen.findByText("$1.00")).toBeTruthy();
      expect(screen.queryByText(LOW_BALANCE)).toBeNull();
    });

    it("explains metered billing for a pay-as-you-go plan, whatever the case or spacing", async () => {
      service.getPaygWallet.mockResolvedValue(wallet());
      renderCard("  PAYG ");
      await loaded();
      expect(screen.getByText(PAYG_COPY)).toBeTruthy();
      expect(screen.queryByText(SUBSCRIPTION_COPY)).toBeNull();
    });

    it("explains overage fallback for a subscription plan", async () => {
      service.getPaygWallet.mockResolvedValue(wallet());
      renderCard("Growth");
      await loaded();
      expect(screen.getByText(SUBSCRIPTION_COPY)).toBeTruthy();
      expect(screen.queryByText(PAYG_COPY)).toBeNull();
    });

    it.each(["Pay as you go", "pay_as_you_go", "Pay-as-you-go"])(
      "explains metered billing when the plan is named %j, not only by the payg slug",
      async (name) => {
        service.getPaygWallet.mockResolvedValue(wallet());
        renderCard(name);
        await loaded();
        expect(screen.getByText(PAYG_COPY)).toBeTruthy();
        expect(screen.queryByText(SUBSCRIPTION_COPY)).toBeNull();
      }
    );

    it("claims neither plan's copy while the plan is unknown", async () => {
      service.getPaygWallet.mockResolvedValue(wallet());
      renderCard("");
      await loaded();
      expect(screen.queryByText(PAYG_COPY)).toBeNull();
      expect(screen.queryByText(SUBSCRIPTION_COPY)).toBeNull();
    });
  });

  describe("spent by category", () => {
    it("is hidden when nothing has been spent", async () => {
      service.getPaygWallet.mockResolvedValue(
        wallet({
          spendByMeter: [{ meter: "messages", spentUsd: 0, quantity: 0 }],
        })
      );
      renderCard();
      await loaded();
      expect(screen.queryByText("Spent by category")).toBeNull();
      expect(screen.queryByText("Email")).toBeNull();
    });

    it("is hidden when the API sends no spend list", async () => {
      service.getPaygWallet.mockResolvedValue({ balanceUsd: 5 });
      renderCard();
      await loaded();
      expect(screen.queryByText("Spent by category")).toBeNull();
    });

    it("lists the largest spend first, with readable names, quantities and amounts", async () => {
      service.getPaygWallet.mockResolvedValue(
        wallet({
          spendByMeter: [
            { meter: "aiCredits", spentUsd: 1.5, quantity: 1200 },
            { meter: "messages", spentUsd: 12.5, quantity: 12500 },
            { meter: "goldrushCredits", spentUsd: 3, quantity: 40 },
            { meter: "onchainCredits", spentUsd: 2.25, quantity: 0 },
            { meter: "ons_plus", spentUsd: 0.75, quantity: 10 },
            { meter: "in_app_push", spentUsd: 0.5, quantity: 5 },
            { meter: "mystery_meter", spentUsd: 0.25, quantity: 1 },
            { meter: "free_meter", spentUsd: 0, quantity: 99 },
          ],
        })
      );
      renderCard();
      await screen.findByText("Spent by category");
      const section = (
        screen.getByText("Spent by category").parentElement as HTMLElement
      ).querySelector(".space-y-1") as HTMLElement;
      const rows = Array.from(section.children).map((r) => r.textContent);
      expect(rows).toEqual([
        "Email · 12,500$12.50",
        "Onchain credits · 40$3.00",
        "Onchain credits$2.25",
        "AI credits · 1,200$1.50",
        "Import verification · 10$0.75",
        "In-app push · 5$0.50",
        "mystery_meter · 1$0.25",
      ]);
    });

    it("shows sub-cent spend as under one cent, and larger spend to the cent", async () => {
      service.getPaygWallet.mockResolvedValue(
        wallet({
          spendByMeter: [
            { meter: "messages", spentUsd: 0.0004, quantity: 1 },
            { meter: "aiCredits", spentUsd: 0.12345, quantity: 1 },
            { meter: "ons_plus", spentUsd: 1234.5, quantity: 1 },
          ],
        })
      );
      renderCard();
      await screen.findByText("Spent by category");
      expect(screen.getByText("<$0.01")).toBeTruthy();
      expect(screen.getByText("$0.12")).toBeTruthy();
      expect(screen.getByText("$1,234.50")).toBeTruthy();
    });
  });

  describe("recent activity", () => {
    it("is hidden when the ledger is empty", async () => {
      service.getPaygWallet.mockResolvedValue(wallet({ ledger: [] }));
      renderCard();
      await loaded();
      expect(screen.queryByText("Recent activity")).toBeNull();
    });

    it("is hidden when the API sends no ledger", async () => {
      service.getPaygWallet.mockResolvedValue({ balanceUsd: 5 });
      renderCard();
      await loaded();
      expect(screen.queryByText("Recent activity")).toBeNull();
    });

    const activityRows = () => {
      const heading = screen.getByText("Recent activity");
      return Array.from((heading.parentElement as HTMLElement).children)
        .slice(1)
        .map((row) => ({
          label: within(row as HTMLElement).getAllByText(/./)[0]?.textContent,
          text: row.textContent,
        }));
    };

    it("describes each entry by kind and meter, converting micro-USD to USD", async () => {
      service.getPaygWallet.mockResolvedValue(
        wallet({
          ledger: [
            { id: "1", kind: "topup", deltaMicroUsd: 25_000_000 },
            { id: "2", kind: "grant", deltaMicroUsd: 5_000_000 },
            { id: "3", kind: "adjustment", deltaMicroUsd: -1_500_000 },
            {
              id: "4",
              kind: "debit",
              meter: "aiCredits",
              quantity: 1200,
              deltaMicroUsd: -7_200,
            },
            {
              id: "5",
              kind: "debit",
              meter: "goldrushCredits",
              quantity: 0,
              deltaMicroUsd: -10_000_000,
            },
          ],
        })
      );
      renderCard();
      await screen.findByText("Recent activity");
      expect(activityRows().map((r) => r.text)).toEqual([
        "Top up$25.00",
        "Credit grant$5.00",
        "Adjustment-$1.50",
        "AI credits · 1,200-<$0.01",
        "Onchain credits-$10.00",
      ]);
    });

    it("falls back to Usage or the raw meter key for a debit it cannot name, and shows a one micro-dollar debit as under one cent", async () => {
      service.getPaygWallet.mockResolvedValue(
        wallet({
          ledger: [
            { id: "1", kind: "debit", meter: null, deltaMicroUsd: -50 },
            { id: "2", kind: "debit", meter: "strange", deltaMicroUsd: 0 },
            { id: "3", meter: "messages", quantity: 12500, deltaMicroUsd: -1 },
          ],
        })
      );
      renderCard();
      await screen.findByText("Recent activity");
      expect(activityRows().map((r) => r.text)).toEqual([
        "Usage-<$0.01",
        "strange$0.00",
        "Email · 12,500-<$0.01",
      ]);
    });

    it("shows a dash for an amount the API did not send, never 0", async () => {
      service.getPaygWallet.mockResolvedValue(
        wallet({
          ledger: [
            { id: "1", kind: "topup" },
            { id: "2", kind: "topup", deltaMicroUsd: "5000000" },
          ],
        })
      );
      renderCard();
      await screen.findByText("Recent activity");
      expect(activityRows().map((r) => r.text)).toEqual(["Top up-", "Top up-"]);
    });

    it("shows at most the five newest entries as the API ordered them", async () => {
      service.getPaygWallet.mockResolvedValue(
        wallet({
          ledger: Array.from({ length: 8 }, (_, i) => ({
            id: `e${i}`,
            kind: "topup",
            deltaMicroUsd: (i + 1) * 1_000_000,
          })),
        })
      );
      renderCard();
      await screen.findByText("Recent activity");
      expect(activityRows().map((r) => r.text)).toEqual([
        "Top up$1.00",
        "Top up$2.00",
        "Top up$3.00",
        "Top up$4.00",
        "Top up$5.00",
      ]);
    });

    it("shows the entry's date when it has one and omits it otherwise", async () => {
      const createdAt = "2026-11-12T12:00:00.000Z";
      service.getPaygWallet.mockResolvedValue(
        wallet({
          ledger: [
            { id: "1", kind: "topup", deltaMicroUsd: 1_000_000, createdAt },
            { id: "2", kind: "grant", deltaMicroUsd: 2_000_000 },
          ],
        })
      );
      renderCard();
      await screen.findByText("Recent activity");
      const date = new Date(createdAt).toLocaleDateString();
      expect(activityRows().map((r) => r.text)).toEqual([
        `Top up${date}$1.00`,
        "Credit grant$2.00",
      ]);
    });

    it("renders entries without an id", async () => {
      service.getPaygWallet.mockResolvedValue(
        wallet({
          ledger: [
            { kind: "topup", deltaMicroUsd: 1_000_000 },
            { kind: "topup", deltaMicroUsd: 2_000_000 },
          ],
        })
      );
      renderCard();
      await screen.findByText("Recent activity");
      expect(activityRows()).toHaveLength(2);
    });
  });

  describe("top up dialog", () => {
    it("is closed until Top up is pressed, then explains the checkout", async () => {
      service.getPaygWallet.mockResolvedValue(wallet());
      renderCard();
      await loaded();
      expect(screen.queryByRole("dialog")).toBeNull();
      const dialog = await openTopUp();
      expect(
        within(dialog).getByRole("heading", { name: "Top up usage wallet" })
      ).toBeTruthy();
      expect(
        within(dialog).getByText(
          "Pay with crypto via checkout - the balance credits automatically once the payment confirms."
        )
      ).toBeTruthy();
      expect(amountInput().value).toBe("25");
      expect(amountInput().min).toBe("10");
      expect(amountInput().max).toBe("1000");
    });

    it("closes with Cancel without starting a checkout", async () => {
      service.getPaygWallet.mockResolvedValue(wallet());
      renderCard();
      await openTopUp();
      fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).toBeNull();
      });
      expect(service.checkoutCredits).not.toHaveBeenCalled();
      expect(open).not.toHaveBeenCalled();
    });

    describe("deep link", () => {
      it.each([
        ["5", "10"],
        ["0", "10"],
        ["-20", "10"],
        ["10", "10"],
        ["25.2", "26"],
        ["25", "25"],
        ["999.01", "1000"],
        ["5000", "1000"],
      ])("opens prefilled for topup=%s with %s dollars", async (raw, shown) => {
        service.getPaygWallet.mockResolvedValue(wallet());
        renderCard("Growth", `tab=billing&topup=${raw}`);
        await screen.findByRole("dialog");
        expect(amountInput().value).toBe(shown);
      });

      it.each(["abc", "Infinity", ""])(
        "stays closed for an unusable topup=%s",
        async (raw) => {
          service.getPaygWallet.mockResolvedValue(wallet());
          renderCard("Growth", `tab=billing&topup=${raw}`);
          await loaded();
          expect(screen.queryByRole("dialog")).toBeNull();
        }
      );

      it("stays closed when there is no topup parameter", async () => {
        service.getPaygWallet.mockResolvedValue(wallet());
        renderCard();
        await loaded();
        expect(screen.queryByRole("dialog")).toBeNull();
      });

      it("still charges nothing until the user confirms", async () => {
        service.getPaygWallet.mockResolvedValue(wallet());
        renderCard("Growth", "topup=40");
        await screen.findByRole("dialog");
        expect(service.checkoutCredits).not.toHaveBeenCalled();
        expect(open).not.toHaveBeenCalled();
      });
    });

    describe("amount validation", () => {
      it.each([
        ["9", "10"],
        ["9.99", "10"],
        ["0", "10"],
        ["1000.01", "1000"],
        ["1001", "1000"],
        ["-5", "10"],
        ["", ""],
      ])(
        "refuses %j, tells the user, and makes no request",
        async (value, clamped) => {
          service.getPaygWallet.mockResolvedValue(wallet());
          renderCard();
          await openTopUp();
          fireEvent.change(amountInput(), { target: { value } });
          fireEvent.click(continueButton());
          expect(toast.error).toHaveBeenCalledTimes(1);
          expect(toast.error).toHaveBeenCalledWith(AMOUNT_ERROR);
          expect(service.checkoutCredits).not.toHaveBeenCalled();
          expect(open).not.toHaveBeenCalled();
          expect(screen.getByRole("dialog")).toBeTruthy();
          expect((continueButton() as HTMLButtonElement).disabled).toBe(false);
          // An out-of-range number is clamped into range; a blank stays blank.
          expect(amountInput().value).toBe(clamped);
        }
      );

      it("accepts the clamped amount on the next press", async () => {
        service.getPaygWallet.mockResolvedValue(wallet());
        service.checkoutCredits.mockResolvedValue({
          paymentUrl: "https://pay.test/x",
        });
        renderCard();
        await openTopUp();
        fireEvent.change(amountInput(), { target: { value: "5000" } });
        fireEvent.click(continueButton());
        expect(service.checkoutCredits).not.toHaveBeenCalled();
        fireEvent.click(continueButton());
        await waitFor(() => {
          expect(service.checkoutCredits).toHaveBeenCalledWith(
            { organizationId: "org1", amountUsd: 1000 },
            { orgId: "org1" }
          );
        });
      });

      it.each([
        ["10", 10],
        ["1000", 1000],
        ["25", 25],
        ["10.5", 10.5],
      ])("accepts %s and sends it as %s dollars", async (value, amountUsd) => {
        service.getPaygWallet.mockResolvedValue(wallet());
        service.checkoutCredits.mockResolvedValue({
          paymentUrl: "https://pay.test/x",
        });
        renderCard();
        await openTopUp();
        fireEvent.change(amountInput(), { target: { value } });
        fireEvent.click(continueButton());
        await waitFor(() => {
          expect(service.checkoutCredits).toHaveBeenCalledTimes(1);
        });
        expect(service.checkoutCredits).toHaveBeenCalledWith(
          { organizationId: "org1", amountUsd },
          { orgId: "org1" }
        );
        expect(toast.error).not.toHaveBeenCalled();
      });
    });

    describe("starting the checkout", () => {
      it("opens the payment page in a new tab and closes the dialog", async () => {
        service.getPaygWallet.mockResolvedValue(wallet());
        service.checkoutCredits.mockResolvedValue({
          paymentUrl: "https://pay.test/abc",
          reference: "ref1",
        });
        renderCard();
        await openTopUp();
        fireEvent.click(continueButton());
        await waitFor(() => {
          expect(screen.queryByRole("dialog")).toBeNull();
        });
        expect(open).toHaveBeenCalledTimes(1);
        expect(open).toHaveBeenCalledWith("", "_blank");
        expect(replace).toHaveBeenCalledWith("https://pay.test/abc");
        expect(assign).not.toHaveBeenCalled();
        expect(toast.error).not.toHaveBeenCalled();
      });

      it("sends the amount the user typed in the workspace's name", async () => {
        service.getPaygWallet.mockResolvedValue(wallet());
        service.checkoutCredits.mockResolvedValue({
          paymentUrl: "https://pay.test/abc",
        });
        renderCard("Growth", "topup=120");
        await screen.findByRole("dialog");
        fireEvent.click(continueButton());
        await waitFor(() => {
          expect(service.checkoutCredits).toHaveBeenCalledWith(
            { organizationId: "org1", amountUsd: 120 },
            { orgId: "org1" }
          );
        });
      });

      it("navigates this tab to the payment page when the popup is blocked", async () => {
        open.mockImplementation(() => null);
        service.getPaygWallet.mockResolvedValue(wallet());
        service.checkoutCredits.mockResolvedValue({
          paymentUrl: "https://pay.test/abc",
        });
        renderCard();
        await openTopUp();
        fireEvent.click(continueButton());
        await waitFor(() => {
          expect(assign).toHaveBeenCalledWith("https://pay.test/abc");
        });
        expect(assign).toHaveBeenCalledTimes(1);
        expect(replace).not.toHaveBeenCalled();
        await waitFor(() => {
          expect(screen.queryByRole("dialog")).toBeNull();
        });
      });

      it("falls back to this tab when the new tab cannot be pointed at the page", async () => {
        replace.mockImplementationOnce(() => {
          throw new Error("blocked");
        });
        service.getPaygWallet.mockResolvedValue(wallet());
        service.checkoutCredits.mockResolvedValue({
          paymentUrl: "https://pay.test/abc",
        });
        renderCard();
        await openTopUp();
        fireEvent.click(continueButton());
        await waitFor(() => {
          expect(assign).toHaveBeenCalledWith("https://pay.test/abc");
        });
        expect(close).toHaveBeenCalledTimes(1);
      });

      it.each([
        ["an empty url", { paymentUrl: "" }],
        ["no url", {}],
        ["a non-string url", { paymentUrl: 42 }],
      ])(
        "reports a failure and keeps the dialog open when the response has %s",
        async (_name, response) => {
          service.getPaygWallet.mockResolvedValue(wallet());
          service.checkoutCredits.mockResolvedValue(response);
          renderCard();
          await openTopUp();
          fireEvent.click(continueButton());
          await waitFor(() => {
            expect(toast.error).toHaveBeenCalledWith(
              "Checkout could not be started. Please try again."
            );
          });
          expect(open).not.toHaveBeenCalled();
          expect(assign).not.toHaveBeenCalled();
          expect(screen.getByRole("dialog")).toBeTruthy();
          expect((continueButton() as HTMLButtonElement).disabled).toBe(false);
        }
      );

      it("shows the error and charges nothing when the request is rejected", async () => {
        service.getPaygWallet.mockResolvedValue(wallet({ balanceUsd: 42.5 }));
        service.checkoutCredits.mockRejectedValue(new Error("Card declined"));
        renderCard();
        await openTopUp();
        fireEvent.click(continueButton());
        await waitFor(() => {
          expect(toast.error).toHaveBeenCalledWith("Card declined");
        });
        expect(toast.error).toHaveBeenCalledTimes(1);
        expect(open).not.toHaveBeenCalled();
        expect(assign).not.toHaveBeenCalled();
        expect(screen.getByRole("dialog")).toBeTruthy();
        expect((continueButton() as HTMLButtonElement).disabled).toBe(false);
        expect(continueButton().textContent).toBe("Continue to checkout");
        // No optimistic credit, and the wallet is not read again or written.
        expect(screen.getByText("$42.50")).toBeTruthy();
        expect(service.getPaygWallet).toHaveBeenCalledTimes(1);
      });

      it("uses a generic message when the rejection is not an Error", async () => {
        service.getPaygWallet.mockResolvedValue(wallet());
        service.checkoutCredits.mockRejectedValue("nope");
        renderCard();
        await openTopUp();
        fireEvent.click(continueButton());
        await waitFor(() => {
          expect(toast.error).toHaveBeenCalledWith(
            "Checkout could not be started."
          );
        });
      });

      it("does not add the amount to the balance before the payment confirms", async () => {
        service.getPaygWallet.mockResolvedValue(wallet({ balanceUsd: 42.5 }));
        service.checkoutCredits.mockResolvedValue({
          paymentUrl: "https://pay.test/abc",
        });
        renderCard();
        await openTopUp();
        fireEvent.click(continueButton());
        await waitFor(() => {
          expect(screen.queryByRole("dialog")).toBeNull();
        });
        expect(screen.getByText("$42.50")).toBeTruthy();
        expect(screen.queryByText("$67.50")).toBeNull();
        expect(service.getPaygWallet).toHaveBeenCalledTimes(1);
        expect(
          client.getQueryData(["billing", "payg-wallet", "org1"])
        ).toMatchObject({ balanceUsd: 42.5 });
      });

      it("allows trying again after a failure", async () => {
        service.getPaygWallet.mockResolvedValue(wallet());
        service.checkoutCredits.mockRejectedValueOnce(new Error("flaky"));
        service.checkoutCredits.mockResolvedValueOnce({
          paymentUrl: "https://pay.test/again",
        });
        renderCard();
        await openTopUp();
        fireEvent.click(continueButton());
        await waitFor(() => {
          expect(toast.error).toHaveBeenCalledWith("flaky");
        });
        fireEvent.click(continueButton());
        await waitFor(() => {
          expect(replace).toHaveBeenCalledWith("https://pay.test/again");
        });
        expect(service.checkoutCredits).toHaveBeenCalledTimes(2);
      });

      it("disables both buttons while starting, so a double click charges once", async () => {
        const pending = deferred<{ paymentUrl: string }>();
        service.getPaygWallet.mockResolvedValue(wallet());
        service.checkoutCredits.mockReturnValue(pending.promise);
        renderCard();
        await openTopUp();
        const button = continueButton();
        fireEvent.click(button);
        fireEvent.click(button);
        const busy = await screen.findByRole("button", { name: "Starting…" });
        expect((busy as HTMLButtonElement).disabled).toBe(true);
        expect(
          (screen.getByRole("button", { name: "Cancel" }) as HTMLButtonElement)
            .disabled
        ).toBe(true);
        fireEvent.click(busy);
        expect(service.checkoutCredits).toHaveBeenCalledTimes(1);
        await act(async () =>
          pending.resolve({ paymentUrl: "https://pay.test/abc" })
        );
        await waitFor(() => {
          expect(screen.queryByRole("dialog")).toBeNull();
        });
        expect(service.checkoutCredits).toHaveBeenCalledTimes(1);
        expect(open).toHaveBeenCalledTimes(1);
      });
    });
  });
});
