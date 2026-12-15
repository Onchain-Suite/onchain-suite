"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

import {
  type OauthReturn,
  oauthReturnMessage,
  withoutOauthParams,
} from "../utils/oauth-return";

export interface UseOauthReturnOptions {
  /** Display name for a connector id. */
  label: (id: string) => string;
  /** Runs once with the outcome, after the toast: reopen a dialog, refetch. */
  onReturn?: (outcome: OauthReturn) => void;
}

/**
 * Back from a provider's consent screen on any page that passed `returnTo`
 * (the apps in Sources, the email editor): say how it went once, hand the outcome to
 * the page, then drop the params so a reload does not repeat it.
 */
export function useOauthReturn({ label, onReturn }: UseOauthReturnOptions) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams?.toString() ?? "";
  const handled = useRef(false);
  const latest = useRef({ label, onReturn });
  latest.current = { label, onReturn };

  useEffect(() => {
    if (handled.current) return;
    const params = new URLSearchParams(search);
    const outcome = oauthReturnMessage({
      connected: params.get("connected"),
      error: params.get("error"),
      connector: params.get("connector"),
      success: params.get("success"),
      label: latest.current.label,
    });
    if (!outcome) return;
    handled.current = true;
    if (outcome.kind === "success") toast.success(outcome.message);
    else toast.error(outcome.message);
    latest.current.onReturn?.(outcome);
    router.replace(`${pathname}${withoutOauthParams(search)}`, {
      scroll: false,
    });
  }, [pathname, router, search]);
}
