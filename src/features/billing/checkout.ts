import { authClient } from "@/lib/auth-client";
import {
  getSelectedOrganizationId,
  isJsonObject,
  ORG_SELECTION_COOKIE,
} from "@/lib/utils";

import { billingService, type PlanCheckoutSlug } from "./billing.service";
import { clampExtraSeats } from "./seat-pricing";
import {
  chosenSize,
  isOwnPage,
  subscribeRequestFor,
} from "./utils/subscribe-request";

/**
 * Blockradar crypto checkout flow (docs/backend.md):
 *   POST /billing/checkout/plan → { paymentUrl, reference } → user pays on
 *   the hosted Blockradar page → the deposit webhook upgrades the org plan →
 *   GET /billing/upgrade/blockradar/{reference} reports the outcome.
 *
 * The pending reference is persisted locally so that when the user comes
 * back to the app after paying, we can poll the reference and confirm the
 * upgrade (see PendingCheckoutBanner).
 */

const PENDING_CHECKOUT_KEY = "onchain.billing.pendingCheckout.v1";

export interface PendingCheckout {
  reference: string;
  plan: string;
  startedAt: number;
  /** Human-readable checkout amount (e.g. "49" / "49 USDC"), when known. */
  amount?: string;
  /** "crypto" (Blockradar) or "card" (Stripe-hosted checkout). */
  paymentMethod?: "crypto" | "card";
  /** Backend checkout mode hint, e.g. "static_link" (Blockradar) or "stripe_checkout". */
  mode?: string;
}

/** Fired whenever the pending checkout changes, so live UI (the pending
 * checkout banner) can pick it up without a remount. */
export const PENDING_CHECKOUT_EVENT = "onchain:billing-checkout";

/**
 * Crypto deposits normally confirm within a couple of minutes. Past this we
 * stop polling and surface a "taking longer than expected" state instead of
 * spinning forever: an abandoned checkout must not leave the banner hitting
 * the status endpoint every few seconds for the life of the session.
 */
export const PENDING_CHECKOUT_TTL_MS = 15 * 60 * 1000;

/**
 * Hard purge window. A pending checkout older than this is dropped on read so
 * a forgotten reference can never haunt the UI across sessions.
 */
const PENDING_CHECKOUT_MAX_AGE_MS = 24 * 60 * 60 * 1000;

/** True once we've waited past {@link PENDING_CHECKOUT_TTL_MS}. */
export const isPendingCheckoutStale = (
  pending: Pick<PendingCheckout, "startedAt">,
  now: number = Date.now()
): boolean => now - pending.startedAt >= PENDING_CHECKOUT_TTL_MS;

const notifyPendingCheckoutChanged = () => {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(PENDING_CHECKOUT_EVENT));
};

/** Display plan name → catalog slug for POST /billing/checkout/plan. */
const PLAN_SLUGS: Record<string, PlanCheckoutSlug> = {
  launch: "launch",
  growth: "growth",
  pro: "pro",
};

/**
 * Every displayed plan is self-serve payable - unknown names normalize to a
 * slug and the backend is the authority (404 Unknown plan on a bad one).
 * Null only for an empty name.
 */
export const planCheckoutSlug = (planName: string): string | null => {
  const key = planName.trim().toLowerCase();
  if (key.length === 0) return null;
  return PLAN_SLUGS[key] ?? key.replace(/[^a-z0-9]+/g, "_");
};

export const readPendingCheckout = (): PendingCheckout | null => {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(PENDING_CHECKOUT_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!isJsonObject(parsed)) return null;
    if (typeof parsed.reference !== "string" || parsed.reference.length === 0) {
      return null;
    }
    const pending: PendingCheckout = {
      reference: parsed.reference,
      plan: typeof parsed.plan === "string" ? parsed.plan : "",
      startedAt:
        typeof parsed.startedAt === "number" ? parsed.startedAt : Date.now(),
      amount: typeof parsed.amount === "string" ? parsed.amount : undefined,
      paymentMethod:
        parsed.paymentMethod === "crypto" || parsed.paymentMethod === "card"
          ? parsed.paymentMethod
          : undefined,
      mode: typeof parsed.mode === "string" ? parsed.mode : undefined,
    };

    // Self-heal: a checkout this old is never going to confirm, so drop it
    // rather than resurrect a stale banner on every page load.
    if (Date.now() - pending.startedAt >= PENDING_CHECKOUT_MAX_AGE_MS) {
      window.localStorage.removeItem(PENDING_CHECKOUT_KEY);
      return null;
    }

    return pending;
  } catch {
    return null;
  }
};

export const writePendingCheckout = (pending: PendingCheckout): void => {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PENDING_CHECKOUT_KEY, JSON.stringify(pending));
  notifyPendingCheckoutChanged();
};

export const clearPendingCheckout = (): void => {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(PENDING_CHECKOUT_KEY);
  notifyPendingCheckoutChanged();
};

/**
 * Open the hosted payment page in a new tab so the app stays alive to track
 * the payment. Returns false only when a popup blocker actually intervened -
 * callers fall back to same-tab navigation.
 *
 * Do NOT pass "noopener" in the features string: per the HTML spec
 * `window.open()` returns null whenever noopener is set, even on success. That
 * made callers read a successful open as "blocked" and navigate the current
 * tab to the payment URL as well, so paying opened two tabs. Instead open a
 * blank tab (same-origin, so the handle is readable), sever `opener` there,
 * then navigate it to the payment page.
 */
export const openCheckoutInNewTab = (paymentUrl: string): boolean => {
  if (typeof window === "undefined") return false;

  const win = window.open("", "_blank");
  if (!win) return false;

  try {
    // Severed while the tab is still about:blank, so the payment page can't
    // reach back into the app (reverse tabnabbing).
    win.opener = null;
  } catch {
    // Some engines disallow the write; navigation below still works.
  }

  try {
    win.location.replace(paymentUrl);
  } catch {
    // Never strand an empty tab - close it and let the caller fall back.
    try {
      win.close();
    } catch {
      /* already gone */
    }
    return false;
  }

  return true;
};

export type CheckoutUpgradeStatus = "pending" | "completed" | "failed";

/**
 * Normalize the status of GET /billing/upgrade/blockradar/{reference}. The
 * exact field name varies with response nesting, so scan the usual spots.
 */
export const normalizeUpgradeStatus = (
  payload: unknown
): CheckoutUpgradeStatus => {
  const candidates: unknown[] = [];
  const collect = (value: unknown) => {
    if (!isJsonObject(value)) return;
    candidates.push(value.status, value.state, value.paymentStatus);
    if (isJsonObject(value.data)) collect(value.data);
    if (isJsonObject(value.upgrade)) collect(value.upgrade);
  };
  collect(payload);

  for (const candidate of candidates) {
    if (typeof candidate !== "string") continue;
    const value = candidate.trim().toLowerCase();
    if (
      ["completed", "success", "succeeded", "paid", "confirmed"].includes(value)
    ) {
      return "completed";
    }
    if (
      [
        "failed",
        "expired",
        "cancelled",
        "canceled",
        "amount_mismatch",
      ].includes(value)
    ) {
      return "failed";
    }
  }
  return "pending";
};

export interface StartPlanCheckoutResult {
  paymentUrl: string;
  reference: string;
  amount?: string;
  mode?: string;
  /**
   * The change was made on the spot and `paymentUrl` is our own billing tab,
   * not a payment page: a workspace that already subscribes has its plan
   * resized instead of being sent to a second checkout.
   */
  applied?: boolean;
}

/**
 * Take the browser where a started checkout points: a payment page in a new
 * tab, or, for a change already applied, our billing tab in this one.
 */
export function followCheckout(
  checkout: StartPlanCheckoutResult,
  navigate: (url: string) => void = (url) => window.location.assign(url)
): void {
  if (checkout.applied || !openCheckoutInNewTab(checkout.paymentUrl)) {
    navigate(checkout.paymentUrl);
  }
}

type ActiveOrgSession = () => Promise<{
  data?: { session?: { activeOrganizationId?: string | null } | null } | null;
}>;

/**
 * The workspace a checkout bills: the explicit id, else the org-switcher
 * cookie, else the session's active organization.
 *
 * Onboarding creates the workspace and makes it active on the SESSION
 * (`/organization/set-active`) but never writes the org-switcher cookie, so a
 * brand-new user reaching the plan step had a workspace and still got "No
 * active organization selected." The session is the source of truth; when it
 * supplies the id we also write the cookie so the rest of the app agrees.
 */
export async function resolveCheckoutOrgId(
  explicit?: string,
  readSession: ActiveOrgSession = () =>
    authClient.getSession() as ReturnType<ActiveOrgSession>
): Promise<string | null> {
  const known = explicit ?? getSelectedOrganizationId();
  if (known) return known;
  try {
    const { data } = await readSession();
    const fromSession = data?.session?.activeOrganizationId?.trim();
    if (!fromSession) return null;
    if (typeof document !== "undefined") {
      document.cookie = `${ORG_SELECTION_COOKIE}=${encodeURIComponent(fromSession)}; path=/; samesite=lax`;
    }
    return fromSession;
  } catch {
    return null;
  }
}

export interface StartPlanCheckoutParams {
  paymentMethod?: "crypto" | "card";
  contacts?: number;
  /** Seats above the tier's included count (a delta, 0-50). */
  extraSeats?: number;
}

/**
 * Start a plan checkout for a display plan name ("Growth", "Pro", …) - crypto
 * (Blockradar, default) or card (Stripe-hosted). Persists the pending
 * reference locally and returns the hosted payment URL to redirect to.
 * Every plan is payable; null only for an empty plan name.
 */
export async function startPlanCheckout(
  planName: string,
  organizationId?: string,
  options?: StartPlanCheckoutParams
): Promise<StartPlanCheckoutResult | null> {
  const slug = planCheckoutSlug(planName);
  if (!slug) return null;

  const orgId = await resolveCheckoutOrgId(organizationId);
  if (!orgId) throw new Error("No active organization selected.");

  // Card = a recurring Stripe subscription (POST /billing/subscribe), not the
  // legacy one-time charge. The backend builds the return URLs from the request
  // Origin, so there's nothing to poll: the subscription confirms via webhook
  // and the success page. Crypto keeps the Blockradar flow below unchanged.
  if (options?.paymentMethod === "card") {
    let url: string | undefined;
    try {
      ({ url } = await billingService.subscribe(
        subscribeRequestFor(slug, orgId, options)
      ));
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Couldn't start the subscription.";
      // Surface the real reason. A card SUBSCRIPTION that can't be created must
      // NOT silently degrade to a one-time crypto charge (that's not a
      // subscription), so this message deliberately avoids the "card payments
      // aren't available" text that makes the plan picker switch to crypto.
      throw new Error(
        message.includes("No Stripe Price")
          ? "Subscriptions aren't enabled for this plan yet (no price configured)."
          : message,
        { cause: error }
      );
    }
    if (!url) {
      throw new Error(
        "Checkout did not return a payment link. Please try again."
      );
    }
    return {
      paymentUrl: url,
      reference: "",
      mode: "stripe_subscription",
      applied: isOwnPage(url, window.location.origin),
    };
  }

  // A slider-sized purchase sends `contacts` so the backend prices by the same
  // curve as GET /billing/contact-pricing (the charge equals the quote). Below
  // the tier's own limit it is ignored, so a plain tier buy is unaffected.
  const contacts = chosenSize(options?.contacts);

  // Extra seats are a delta above the tier's included count; the backend caps
  // and prices them by the same function the quote uses (shown == charged).
  const extraSeats = clampExtraSeats(options?.extraSeats);

  let res;
  try {
    // Card is handled above via /billing/subscribe; only crypto reaches here.
    res = await billingService.checkoutPlan({
      plan: slug,
      organizationId: orgId,
      billingCycle: "monthly",
      ...(contacts ? { contacts } : {}),
      ...(extraSeats > 0 ? { extraSeats } : {}),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Couldn't start checkout.";
    if (message.includes("FIAT_CHECKOUT_UNAVAILABLE")) {
      throw new Error(
        "Card payments aren't available yet - switch to crypto checkout.",
        { cause: error }
      );
    }
    // "Failed to create payment link" here means the backend couldn't mint
    // the payment link - usually missing operator setup (API key, master
    // wallet, webhook) in this environment, not a user problem.
    throw new Error(
      `${message} If this keeps happening, checkout isn't configured for this environment yet - contact support or try again later.`,
      { cause: error }
    );
  }

  const paymentUrl =
    typeof res.paymentUrl === "string" && res.paymentUrl.length > 0
      ? res.paymentUrl
      : "";
  const reference =
    typeof res.reference === "string" && res.reference.length > 0
      ? res.reference
      : "";

  if (!paymentUrl || !reference) {
    throw new Error(
      "Checkout did not return a payment link. Please try again."
    );
  }

  const amount =
    typeof res.amount === "number"
      ? String(res.amount)
      : typeof res.amount === "string" && res.amount.trim().length > 0
        ? res.amount
        : undefined;

  const mode = typeof res.mode === "string" ? res.mode : undefined;
  const paymentMethod =
    options?.paymentMethod ??
    (mode?.toLowerCase().includes("stripe") === true ? "card" : "crypto");

  writePendingCheckout({
    reference,
    plan: planName,
    startedAt: Date.now(),
    amount,
    paymentMethod,
    mode,
  });
  return {
    paymentUrl,
    reference,
    amount,
    mode,
  };
}
