"use client";

import { useEffect } from "react";

import { useLoopsParams } from "./use-loops-params";

/**
 * Steps the URL back one page when the page it names has emptied out, rather
 * than reading that as "no Loops at all". This syncs the URL to what the
 * server returned, so it has no event to hang off.
 */
export function useStepBackEmptyPage(emptyLaterPage: boolean) {
  const { page, setPage } = useLoopsParams();
  useEffect(() => {
    if (emptyLaterPage) setPage(Math.max(1, page - 1));
  }, [emptyLaterPage, page, setPage]);
}
