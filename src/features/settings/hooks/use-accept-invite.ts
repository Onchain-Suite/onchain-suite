"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { AUTH_ROUTES, PRIVATE_ROUTES } from "@/config/app-routes";
import { useSession } from "@/lib/auth-client";

import { organizationMembersService } from "../organization-members.service";
import type { AcceptState } from "../types/invite-accept";
import {
  inviteLoginRedirect,
  toAcceptErrorState,
  writeInviteAcceptedCookies,
} from "../utils/invite-accept";

/**
 * Signs the visitor in (back to this invite) and accepts it exactly once per
 * mount. Both effects drive the router and the network, not React state.
 */
export function useAcceptInvite(token: string) {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [state, setState] = useState<AcceptState>({ phase: "checking" });
  const acceptStartedRef = useRef(false);

  // Unauthenticated users sign in first and come straight back here.
  useEffect(() => {
    if (isPending || session) return;
    router.replace(inviteLoginRedirect(AUTH_ROUTES.LOGIN, token));
  }, [isPending, session, token, router]);

  // Accept exactly once per mount when authenticated.
  useEffect(() => {
    if (isPending || !session || acceptStartedRef.current) return;
    acceptStartedRef.current = true;
    setState({ phase: "accepting" });

    // No cancel flag: the ref guard skips the effect's second run (StrictMode
    // or a changing `router`/`session` identity), so cancelling on cleanup
    // would drop the only response this mount will ever get.
    organizationMembersService
      .acceptInvite(token)
      .then((result) => {
        writeInviteAcceptedCookies(result);
        setState({ phase: "success", result });
        router.replace(PRIVATE_ROUTES.DASHBOARD);
      })
      .catch((error: unknown) => {
        setState(toAcceptErrorState(error));
      });
  }, [isPending, session, token, router]);

  const goToDashboard = () => router.push(PRIVATE_ROUTES.DASHBOARD);

  return { state, goToDashboard };
}
