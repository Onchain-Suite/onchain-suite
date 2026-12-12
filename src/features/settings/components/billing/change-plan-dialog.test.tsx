import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { useEffect } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import ChangePlanDialog from "./change-plan-dialog";

const org = vi.hoisted(() => ({ id: "org1" as string | null }));
vi.mock("@/lib/utils", async () => {
  const actual = await vi.importActual<Record<string, unknown>>("@/lib/utils");
  return { ...actual, getSelectedOrganizationId: () => org.id };
});
const service = vi.hoisted(() => ({
  getPlanUsage: vi.fn(),
  getSubscription: vi.fn(),
}));
vi.mock("@/billing/billing.service", () => ({ billingService: service }));

// The picker has its own tests; here it is a probe that records what the
// dialog hands it and lets a test finish the purchase.
const picker = vi.hoisted(() => ({
  props: null as null | Record<string, unknown>,
  mounts: 0,
}));
vi.mock("@/billing/client", () => ({
  PlanPicker: (
    props: Record<string, unknown> & { onCompleted: () => void }
  ) => {
    picker.props = props;
    // oxlint-disable-next-line react-hooks/rules-of-hooks -- probe inside a mock
    useEffect(() => {
      picker.mounts += 1;
    }, []);
    return (
      <button type="button" onClick={props.onCompleted}>
        Finish purchase
      </button>
    );
  },
}));

const UNKNOWN_SIZE = {
  units: null,
  hasSubscription: false,
  canResize: false,
  monthlyPrice: null,
  upgradeChargedNow: false,
};

let client: QueryClient;
function renderDialog(props: Parameters<typeof ChangePlanDialog>[0] = {}) {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ChangePlanDialog {...props} />
    </QueryClientProvider>
  );
}

const openDialog = (name = "Change plan") =>
  fireEvent.click(screen.getByRole("button", { name }));

describe("ChangePlanDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    org.id = "org1";
    picker.props = null;
    picker.mounts = 0;
    service.getPlanUsage.mockRejectedValue(new Error("unavailable"));
    service.getSubscription.mockRejectedValue(new Error("unavailable"));
  });

  it("offers a Change plan button and keeps the picker closed until it is pressed", () => {
    renderDialog();
    expect(screen.getByRole("button", { name: "Change plan" })).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(picker.props).toBeNull();
  });

  it("opens a dialog that explains the plan choice and payment methods", async () => {
    renderDialog();
    openDialog();
    const dialog = await screen.findByRole("dialog");
    expect(dialog.textContent).toContain("Choose your plan");
    expect(
      screen.getByRole("heading", { name: "Choose your plan" })
    ).toBeTruthy();
    expect(
      screen.getByText(
        "Move the slider to the list size you need. Pay by card (Stripe) or crypto - your plan unlocks once payment confirms."
      )
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Finish purchase" })
    ).toBeTruthy();
  });

  it("opens from a custom trigger instead of the default button", async () => {
    renderDialog({ trigger: <button type="button">Upgrade now</button> });
    expect(screen.queryByRole("button", { name: "Change plan" })).toBeNull();
    openDialog("Upgrade now");
    expect(await screen.findByRole("dialog")).toBeTruthy();
  });

  it("hands the picker the current plan name and the Upgrade to label", async () => {
    renderDialog({ currentPlan: "Growth" });
    openDialog();
    await screen.findByRole("dialog");
    expect(picker.props?.currentPlan).toBe("Growth");
    expect(picker.props?.submitLabel).toBe("Upgrade to");
  });

  it("passes no current plan through when none is given", async () => {
    renderDialog();
    openDialog();
    await screen.findByRole("dialog");
    expect(picker.props?.currentPlan).toBeUndefined();
  });

  it("tells the picker the size is unknown while the subscription has not answered", async () => {
    service.getSubscription.mockReturnValue(new Promise(() => {}));
    renderDialog();
    openDialog();
    await screen.findByRole("dialog");
    expect(picker.props?.current).toEqual(UNKNOWN_SIZE);
  });

  it("tells the picker the size is unknown when the subscription read fails", async () => {
    service.getPlanUsage.mockResolvedValue({
      plan: { monthlyPrice: 49 },
      meters: { contacts: { limit: 7500 } },
    });
    renderDialog();
    openDialog();
    await screen.findByRole("dialog");
    await waitFor(() => {
      expect(service.getSubscription).toHaveBeenCalled();
    });
    expect(picker.props?.current).toEqual(UNKNOWN_SIZE);
  });

  it("reads the plan size from the selected workspace's own subscription", async () => {
    service.getPlanUsage.mockResolvedValue({
      plan: { key: "launch", monthlyPrice: 49 },
      meters: { contacts: { limit: 7500 } },
    });
    service.getSubscription.mockResolvedValue({
      hasSubscription: true,
      canResize: true,
      billedUnits: 5000,
      upgradeChargedNow: true,
      planExpiresAt: "2026-12-25T00:00:00.000Z",
      paidTimeCredited: true,
    });
    renderDialog({ currentPlan: "Launch" });
    openDialog();
    await waitFor(() => {
      expect(picker.props?.current).toEqual({
        units: 5000,
        hasSubscription: true,
        canResize: true,
        monthlyPrice: 49,
        upgradeChargedNow: true,
        paidThrough: "2026-12-25T00:00:00.000Z",
        paidTimeCredited: true,
      });
    });
    expect(service.getSubscription).toHaveBeenCalledWith("org1");
    expect(service.getPlanUsage).toHaveBeenCalledWith("org1");
  });

  it("falls back to the plan's contact limit when the subscription has no size", async () => {
    service.getPlanUsage.mockResolvedValue({
      plan: { monthlyPrice: 0 },
      meters: { contacts: { limit: 7500 } },
    });
    service.getSubscription.mockResolvedValue({ hasSubscription: false });
    renderDialog();
    openDialog();
    await waitFor(() => {
      expect(picker.props?.current).toMatchObject({
        units: 7500,
        hasSubscription: false,
        canResize: false,
        monthlyPrice: null,
      });
    });
  });

  it("does not treat a subscription that cannot be resized as resizable", async () => {
    service.getSubscription.mockResolvedValue({
      hasSubscription: true,
      billedUnits: 5000,
    });
    renderDialog();
    openDialog();
    await waitFor(() => {
      expect(picker.props?.current).toMatchObject({
        units: 5000,
        hasSubscription: true,
        canResize: false,
        upgradeChargedNow: false,
      });
    });
  });

  it("starts the picker over once the current size becomes known", async () => {
    let answer!: (v: unknown) => void;
    service.getSubscription.mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      })
    );
    renderDialog();
    openDialog();
    await screen.findByRole("dialog");
    expect(picker.mounts).toBe(1);
    await act(async () => answer({ hasSubscription: true, billedUnits: 9000 }));
    await waitFor(() => {
      expect(picker.props?.current).toMatchObject({ units: 9000 });
    });
    expect(picker.mounts).toBe(2);
  });

  describe("when the purchase completes", () => {
    it("refreshes every billing read and closes the dialog", async () => {
      renderDialog();
      const invalidate = vi.spyOn(client, "invalidateQueries");
      openDialog();
      fireEvent.click(
        await screen.findByRole("button", { name: "Finish purchase" })
      );
      expect(invalidate).toHaveBeenCalledTimes(1);
      expect(invalidate).toHaveBeenCalledWith({ queryKey: ["billing"] });
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).toBeNull();
      });
    });

    it("leaves the billing reads alone when the dialog is closed without buying", async () => {
      renderDialog();
      const invalidate = vi.spyOn(client, "invalidateQueries");
      openDialog();
      await screen.findByRole("dialog");
      fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).toBeNull();
      });
      expect(invalidate).not.toHaveBeenCalled();
    });

    it("can be opened again afterwards", async () => {
      renderDialog();
      openDialog();
      fireEvent.click(
        await screen.findByRole("button", { name: "Finish purchase" })
      );
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).toBeNull();
      });
      openDialog();
      expect(await screen.findByRole("dialog")).toBeTruthy();
    });
  });
});
