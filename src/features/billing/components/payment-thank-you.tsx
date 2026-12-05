"use client";

import {
  ArrowRight01Icon,
  CheckmarkCircle02Icon,
  RefreshIcon,
} from "@hugeicons/core-free-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { Button } from "@/ui/button";

import { billingService } from "../billing.service";
import {
  clearPendingCheckout,
  normalizeUpgradeStatus,
  readPendingCheckout,
} from "../checkout";
import { hugeicon } from "@/shared/components/common/hugeicon";
import { PRIVATE_ROUTES } from "@/shared/config/app-routes";

const ArrowPathIcon = hugeicon(RefreshIcon, "ArrowPathIcon");
const ArrowRightIcon = hugeicon(ArrowRight01Icon, "ArrowRightIcon");
const CheckCircleIcon = hugeicon(CheckmarkCircle02Icon, "CheckCircleIcon");

type PageState = "confirming" | "confirmed" | "processing" | "failed";

const FAILED_URL_STATUSES = new Set([
  "failed",
  "cancelled",
  "canceled",
  "expired",
  "error",
]);

/**
 * Landing page for the hosted Blockradar payment link
 * (pay.blockradar.co/onchainsuite-payment-link). When we know the upgrade
 * reference - from a `?reference=` query param or the locally stored pending
 * checkout - the page polls until the deposit webhook confirms and unlocks
 * the plan. Without a reference (or without a session) it degrades to a
 * static "payment received" confirmation, since activation happens
 * server-side via the webhook either way.
 */
export function PaymentThankYou() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const [confirmed, setConfirmed] = useState(false);

  const [pending, setPending] = useState(() => readPendingCheckout());
  useEffect(() => {
    setPending(readPendingCheckout());
  }, []);

  const reference = useMemo(() => {
    const fromUrl = (
      searchParams?.get("reference") ??
      searchParams?.get("ref") ??
      ""
    ).trim();
    return fromUrl.length > 0 ? fromUrl : (pending?.reference ?? "");
  }, [searchParams, pending?.reference]);

  // Blockradar's redirect may carry ?status= - treat explicit failure values
  // as a failed checkout, but keep polling: a late webhook can still confirm.
  const failedFromUrl = FAILED_URL_STATUSES.has(
    (searchParams?.get("status") ?? "").trim().toLowerCase()
  );

  // A Stripe subscription Checkout redirects back here with
  // ?ref=<org>:<plan>:<epoch> (and ?provider=stripe once the backend sets it).
  // That reference is NOT a Blockradar deposit reference, so the status poll
  // below must be skipped and the provider named "Stripe" - otherwise a card
  // subscriber sees the crypto "confirming with Blockradar" copy. The card path
  // in startPlanCheckout returns without writing a pending checkout, so we can't
  // rely on `pending` alone: detect the provider from the URL too.
  const isStripeSubscription = useMemo(() => {
    const provider = (searchParams?.get("provider") ?? "").trim().toLowerCase();
    if (provider === "stripe") return true;
    if (
      pending?.paymentMethod === "card" ||
      pending?.mode?.toLowerCase().includes("stripe") === true
    ) {
      return true;
    }
    // Fallback: the subscription reference shape, "<id>:<plan>:<epoch>".
    return /:(launch|growth|send|pro|enterprise):\d+$/i.test(reference);
  }, [searchParams, pending?.paymentMethod, pending?.mode, reference]);

  // The pending checkout stores the plan as a backend id/slug (e.g.
  // "cmrgnlkg500003oiszhyn1fvi"), never a display name - resolve it against the
  // plans catalog so we never show a raw id on the receipt.
  const plansQuery = useQuery({
    queryKey: ["billing", "plans"],
    queryFn: () => billingService.getPlans(),
    staleTime: 5 * 60_000,
  });

  // Resolve the plan the user is subscribing to. The card (Stripe) path never
  // writes a pending checkout, so `pending` is null there - read the plan from
  // the URL (`?plan=`, set by the subscription success URL) first, then fall
  // back to the locally stored crypto pending, then to the plan embedded in the
  // subscription reference "<org>:<plan>:<epoch>".
  const rawPlan = useMemo(() => {
    const fromUrl = (searchParams?.get("plan") ?? "").trim();
    if (fromUrl) return fromUrl;
    const fromPending = (pending?.plan ?? "").trim();
    if (fromPending) return fromPending;
    const parts = reference.split(":");
    if (parts.length >= 3) {
      const candidate = (parts[parts.length - 2] ?? "").trim();
      if (candidate) return candidate;
    }
    return "";
  }, [searchParams, pending?.plan, reference]);

  const planName = useMemo(() => {
    if (!rawPlan) return "";
    const key = rawPlan.toLowerCase();
    const match = (plansQuery.data?.plans ?? []).find((p) => {
      const id = typeof p.id === "string" ? p.id.toLowerCase() : "";
      const slug = typeof p.slug === "string" ? p.slug.toLowerCase() : "";
      const name = typeof p.name === "string" ? p.name.toLowerCase() : "";
      return key === id || key === slug || key === name;
    });
    if (typeof match?.name === "string" && match.name) return match.name;
    // No catalog match: never render a raw backend id. A long id-like token
    // (no spaces) collapses to empty so the copy falls back to "new plan".
    const looksLikeId =
      !rawPlan.includes(" ") && /^[a-z0-9]{16,}$/i.test(rawPlan);
    if (looksLikeId) return "";
    // A short plan key like "launch" (no catalog yet) renders title-cased so
    // the receipt reads "Launch", never "launch".
    return rawPlan.includes(" ")
      ? rawPlan
      : rawPlan.charAt(0).toUpperCase() + rawPlan.slice(1).toLowerCase();
  }, [plansQuery.data, rawPlan]);

  const providerLabel = isStripeSubscription ? "Stripe" : "Blockradar";

  const statusQuery = useQuery({
    queryKey: ["billing", "checkout-status", reference],
    queryFn: () => billingService.getBlockradarUpgradeStatus(reference),
    // Only Blockradar deposits are pollable here; a Stripe subscription confirms
    // via its own webhook, so polling its ref against the Blockradar status
    // endpoint would just error on a loop.
    enabled: reference.length > 0 && !confirmed && !isStripeSubscription,
    refetchInterval: 7_000,
    refetchIntervalInBackground: true,
    retry: false,
  });

  useEffect(() => {
    if (confirmed || !statusQuery.data) return;
    if (normalizeUpgradeStatus(statusQuery.data) === "completed") {
      setConfirmed(true);
      clearPendingCheckout();
      queryClient.invalidateQueries({ queryKey: ["billing"] });
    }
  }, [statusQuery.data, confirmed, queryClient]);

  // Failed/unknown statuses aren't surfaced as errors here - the user just
  // paid, and false alarms (webhook lag, logged-out polling) would be worse
  // than the neutral "being confirmed" message.
  const state: PageState = confirmed
    ? "confirmed"
    : failedFromUrl
      ? "failed"
      : reference.length > 0 && !statusQuery.isError
        ? "confirming"
        : "processing";

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-lg text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 ring-1 ring-primary/20">
          <CheckCircleIcon
            aria-hidden="true"
            className="h-9 w-9 text-primary"
          />
        </div>

        <h1 className="mt-6 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {state === "failed"
            ? "Payment not completed"
            : "Thank you - payment received!"}
        </h1>

        <p className="mt-3 text-base text-muted-foreground">
          {state === "confirmed"
            ? `Your ${planName || "new"} plan is active and every feature is unlocked. Welcome aboard.`
            : state === "failed"
              ? "The checkout was cancelled or didn't go through. No worries - you can restart the upgrade anytime from Settings → Billing."
              : planName
                ? `Your ${planName} plan is activating. We're confirming your payment with ${providerLabel} - this usually takes a couple of minutes.`
                : `We're confirming your payment with ${providerLabel}. Your plan activates automatically - this usually takes a couple of minutes.`}
        </p>

        <div className="mt-6 rounded-2xl border border-border bg-card px-5 py-4 text-left">
          {state === "confirmed" ? (
            <div className="flex items-center gap-2 text-sm text-foreground">
              <CheckCircleIcon
                aria-hidden="true"
                className="h-5 w-5 shrink-0 text-success"
              />
              <span>
                <span className="font-medium">Payment confirmed.</span>{" "}
                {planName ? `${planName} plan activated.` : "Plan activated."}
              </span>
            </div>
          ) : state === "failed" ? (
            <div className="text-sm text-foreground">
              <span className="font-medium">Nothing was charged.</span>{" "}
              <span className="text-muted-foreground">
                If you did complete the payment, keep this page open - it
                updates automatically when the transaction confirms.
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm text-foreground">
              <ArrowPathIcon
                aria-hidden="true"
                className="h-4 w-4 shrink-0 animate-spin text-primary"
              />
              <span>
                <span className="font-medium">
                  {state === "confirming"
                    ? "Confirming your payment…"
                    : "Payment processing."}
                </span>{" "}
                <span className="text-muted-foreground">
                  You can head back to the app now - everything unlocks the
                  moment it confirms.
                </span>
              </span>
            </div>
          )}
          {reference ? (
            <p className="mt-2 text-xs text-muted-foreground">
              Reference: <span className="font-mono">{reference}</span>
            </p>
          ) : null}
        </div>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild className="w-full rounded-xl px-6 sm:w-auto">
            <Link href={PRIVATE_ROUTES.DASHBOARD}>
              Go to dashboard
              <ArrowRightIcon aria-hidden="true" className="ml-2 h-4 w-4" />
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="w-full rounded-xl px-6 sm:w-auto"
          >
            <Link href={`${PRIVATE_ROUTES.SETTINGS}?tab=billing`}>
              View billing
            </Link>
          </Button>
        </div>

        <p className="mt-6 text-xs text-muted-foreground">
          Questions about your payment? Contact support
          {reference ? " and include the reference above" : ""}.
        </p>
      </div>
    </main>
  );
}
