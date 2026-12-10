"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import {
  readSheetsOauthReturn,
  SHEETS_RETURN_PARAMS,
  SHEETS_SOURCE_PARAM,
} from "../utils/google-oauth-return";

/**
 * The source whose connect dialog the address asks to open (`?source=`), and
 * the result of a Google sign-in for Sheets (`?sheets_oauth=`), said once as
 * a toast. Either way the Sheets dialog opens again, so a failed sign-in
 * leaves the person where they were. The params are dropped once read so a
 * reload does not repeat them.
 */
export function useSourceDeepLink(): string | null {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams?.toString() ?? "";
  const handled = useRef(false);
  const [source, setSource] = useState<string | null>(null);

  useEffect(() => {
    if (handled.current) return;
    const params = new URLSearchParams(search);
    const outcome = readSheetsOauthReturn(params);
    const asked = params.get("source");
    if (!outcome && !asked) return;
    handled.current = true;
    if (outcome?.kind === "ok") toast.success(outcome.message);
    else if (outcome) toast.error(outcome.message);
    setSource(asked ?? SHEETS_SOURCE_PARAM);
    for (const k of SHEETS_RETURN_PARAMS) params.delete(k);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [pathname, router, search]);

  return source;
}
