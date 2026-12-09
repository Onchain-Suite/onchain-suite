"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { AUTH_ROUTES } from "@/config/app-routes";
import { useSession } from "@/lib/auth-client";

import { currentOAuthQuery, OAuthShell, OAuthSpinner } from "./oauth-shell";

const LOOP_KEY = "oauth-signin-hops";
const LOOP_WINDOW_MS = 30_000;
const LOOP_LIMIT = 3;

/**
 * The backend's OAuth login page. Signed out: send the member to the normal
 * sign-in with a redirect back here. Signed in: hand the request back to the
 * backend's authorize endpoint, which now sees the session and moves on to
 * the workspace picker.
 *
 * If the dashboard thinks the member is signed in but the backend does not,
 * the two would bounce forever; after a few hops in 30 seconds we stop and
 * ask the member to sign in again.
 */
export function OAuthSignInView() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [looping, setLooping] = useState(false);

  useEffect(() => {
    if (isPending) return;
    const query = currentOAuthQuery();
    if (!session?.user) {
      const back = `/oauth/signin${query ? `?${query}` : ""}`;
      router.replace(
        `${AUTH_ROUTES.LOGIN}?redirectTo=${encodeURIComponent(back)}`
      );
      return;
    }
    const now = Date.now();
    const hops = (
      JSON.parse(sessionStorage.getItem(LOOP_KEY) ?? "[]") as number[]
    ).filter((t) => now - t < LOOP_WINDOW_MS);
    if (hops.length >= LOOP_LIMIT) {
      sessionStorage.removeItem(LOOP_KEY);
      setLooping(true);
      return;
    }
    sessionStorage.setItem(LOOP_KEY, JSON.stringify([...hops, now]));
    window.location.assign(`/api/v1/auth/oauth2/authorize?${query}`);
  }, [isPending, router, session]);

  if (looping) {
    return (
      <OAuthShell
        title="We could not confirm your sign-in"
        subtitle="Sign out of the dashboard, sign in again, then retry connecting the app."
      />
    );
  }
  return <OAuthSpinner label="Signing you in…" />;
}
