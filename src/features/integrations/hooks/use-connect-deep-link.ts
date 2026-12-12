"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import {
  afterConnectDeepLink,
  CONNECT_PARAM,
  type ConnectTarget,
  readConnectDeepLink,
} from "../utils/connect-deep-link";

/**
 * The connect dialog `?connect=<id>` asks for: read on the first render, so
 * the right tab paints first, and again whenever the param comes back (an
 * in-app link). Once read, `connect` is dropped from the address and `tab`
 * set, so a reload or Back does not open the dialog again. An unknown id is
 * dropped quietly. Opening the dialog never starts OAuth.
 */
export function useConnectDeepLink(): ConnectTarget | null {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams?.toString() ?? "";
  const [target, setTarget] = useState<ConnectTarget | null>(() =>
    readConnectDeepLink(new URLSearchParams(search))
  );

  useEffect(() => {
    const params = new URLSearchParams(search);
    if (!params.has(CONNECT_PARAM)) return;
    const next = readConnectDeepLink(params);
    // Same target, same object: no re-render, so this cannot loop.
    if (next)
      setTarget((prev) =>
        prev?.tab === next.tab && prev.id === next.id ? prev : next
      );
    router.replace(`${pathname}${afterConnectDeepLink(search, next)}`, {
      scroll: false,
    });
  }, [pathname, router, search]);

  return target;
}
