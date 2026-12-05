"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";

import { AUTH_ROUTES, PRIVATE_ROUTES } from "@/config/app-routes";
import { useSession } from "@/lib/auth-client";

import { HANDOFF_MODE } from "../constants/guided";
import {
  isOnboardedUser,
  onboardingCompleteCookie,
  selectedOrgCookie,
} from "../utils/onboarding-flow-completion";
import { FIRST_MILE_STARTED_KEY, WIZARD_STARTED_KEY } from "@/onboarding";

/**
 * Auth guards, the invited-member bounce, the missing-org toast and the
 * wizard clocks. Everything here syncs with the outside world (router,
 * cookies, storage), which is what effects are for.
 */
export function useOnboardingFlowSession() {
  const { push } = useRouter();
  const searchParams = useSearchParams();
  const { data: session, isPending } = useSession();

  // The invited developer the owner handed setup to runs a separate, scoped flow
  // (sending domain + contract against the existing org).
  const handoffMode = searchParams?.get("mode") === HANDOFF_MODE;

  useEffect(() => {
    if (!isPending && !session) {
      push(AUTH_ROUTES.LOGIN);
    }
  }, [session, isPending, push]);

  // Safety net: onboarding is the OWNER's journey. The backend marks
  // `user.onboardingCompleted` true for invited members on invite accept
  // (docs/backend.md 2026-07-29), so anyone carrying that flag is bounced
  // straight to the team dashboard. The handoff flow is the one exception.
  useEffect(() => {
    if (handoffMode) return;
    if (isPending || !session) return;
    if (!isOnboardedUser(session.user)) return;
    document.cookie = onboardingCompleteCookie();
    const orgCookie = selectedOrgCookie(session.session?.activeOrganizationId);
    if (orgCookie) document.cookie = orgCookie;
    push(PRIVATE_ROUTES.DASHBOARD);
  }, [handoffMode, isPending, session, push]);

  useEffect(() => {
    const reason = searchParams?.get("reason") ?? null;
    if (reason === "missing_org") {
      // A fixed id dedupes the toast: this effect re-runs under StrictMode and
      // whenever searchParams changes (e.g. `step` being set).
      toast.error("Please complete onboarding to continue.", {
        id: "onboarding-missing-org",
      });
    }
  }, [searchParams]);

  useEffect(() => {
    if (!isPending && session) {
      const now = String(Date.now());
      // Per-session wizard clock (cleared on completion).
      if (!sessionStorage.getItem(WIZARD_STARTED_KEY)) {
        sessionStorage.setItem(WIZARD_STARTED_KEY, now);
      }
      // Durable first-mile clock: survives the hop to the dashboard and reloads.
      // Not cleared here - `useTimeToValue` closes it.
      try {
        if (!localStorage.getItem(FIRST_MILE_STARTED_KEY)) {
          localStorage.setItem(FIRST_MILE_STARTED_KEY, now);
        }
      } catch {
        // storage blocked (private mode); time-to-value simply won't report
      }
    }
  }, [session, isPending]);

  return { session, isPending, user: session?.user, handoffMode, push };
}
