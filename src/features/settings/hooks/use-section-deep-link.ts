"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { resolveSectionAction } from "../utils/section-deep-link";
import { channelSetupHref } from "@/channels";

/**
 * Follows `?section=<id>`: scrolls a known card into view, or sends the
 * moved sender-verification link on to the email channel setup. Both are
 * side effects on the outside world (DOM scroll, navigation).
 */
export function useSectionDeepLink(): void {
  const router = useRouter();
  const searchParams = useSearchParams();
  const section = searchParams?.get("section") ?? null;

  useEffect(() => {
    const action = resolveSectionAction(section);
    if (!action) return;
    if (action.type === "redirect-to-email-channel") {
      router.replace(channelSetupHref("email"));
      return;
    }
    document
      .getElementById(action.id)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [section, router]);
}
