"use client";

import { useEffect, useMemo } from "react";

import { usePersistedHistory } from "./use-persisted-history";
import { audienceService } from "@/audience/audience.service";
import {
  IMPORT_HISTORY_KEY,
  RECONCILE_POLL_MS,
} from "@/audience/constants/import-export";
import type {
  ImportHistoryItem,
  ImportHistoryStatus,
} from "@/audience/types/import-export";
import {
  causeHttpStatus,
  importHistorySignature,
  mergeImportJobStatus,
  pendingImportKey,
} from "@/audience/utils/import-export/history";

/**
 * Import history plus the one-shot reconcile loop for rows that are still
 * non-terminal. Import jobs outlive the page: if you start one and navigate
 * away, the row is persisted as "queued" and nothing ever re-polls it, so it
 * shows "Queued" forever even after the worker finished. On mount (and every
 * few seconds while any row is pending) re-fetch each pending job and settle
 * its row. The key is the set of pending ids, so the interval tears down once
 * everything is terminal.
 */
export function useImportHistory() {
  const [importHistory, setImportHistory] =
    usePersistedHistory<ImportHistoryItem>(IMPORT_HISTORY_KEY);

  const pendingKey = useMemo(
    () => pendingImportKey(importHistory),
    [importHistory]
  );

  useEffect(() => {
    if (!pendingKey) return;
    const ids = pendingKey.split(",").filter(Boolean);
    if (ids.length === 0) return;
    let cancelled = false;

    const reconcile = async () => {
      const results = await Promise.all(
        ids.map(async (jobId) => {
          try {
            return {
              jobId,
              status: await audienceService.getImportJob(jobId),
              notFound: false,
            };
          } catch (err) {
            // Distinguish "job is gone" (404) from a transient/offline error:
            // only the former is terminal. The service throws Error with the
            // axios error as `cause`, so read the real HTTP status off that.
            return {
              jobId,
              status: null,
              notFound: causeHttpStatus(err) === 404,
            };
          }
        })
      );
      if (cancelled) return;
      setImportHistory((prev) => {
        let changed = false;
        const next = prev.map((x) => {
          const hit = results.find((r) => r?.jobId === x.jobId);
          if (!hit) return x;
          // Backend can't find the job anymore: settle the row as expired so it
          // stops spinning "Queued" forever.
          if (!hit.status) {
            if (hit.notFound && x.status !== "expired") {
              changed = true;
              return { ...x, status: "expired" as ImportHistoryStatus };
            }
            return x;
          }
          const merged = mergeImportJobStatus(x, hit.status);
          if (importHistorySignature(merged) !== importHistorySignature(x))
            changed = true;
          return merged;
        });
        return changed ? next : prev;
      });
    };

    reconcile().catch(() => undefined);
    const timer = window.setInterval(() => {
      reconcile().catch(() => undefined);
    }, RECONCILE_POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [pendingKey, setImportHistory]);

  return { importHistory, setImportHistory };
}
