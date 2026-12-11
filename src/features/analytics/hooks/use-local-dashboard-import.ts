"use client";

import { type QueryClient, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

import { getSelectedOrganizationId } from "@/lib/utils";

import { analyticsKeys } from "../analytics.queries";
import { dashboardsApi } from "../dashboards.service";
import {
  importedFlagKey,
  type ImportPlan,
  legacyStorageKey,
  planLocalImport,
} from "../utils/local-import";
import { useDashboardList } from "./use-dashboards";

async function moveToAccount(
  orgId: string,
  plan: ImportPlan,
  qc: QueryClient
): Promise<void> {
  let moved = 0;
  try {
    for (const d of plan.custom) {
      await dashboardsApi.create(d);
      moved += 1;
    }
    for (const b of plan.builtIn) {
      await dashboardsApi.update(b.id, { charts: b.charts });
      moved += 1;
    }
  } catch {
    toast.error("Some dashboards could not be moved from this browser.");
  }
  await qc.invalidateQueries({
    queryKey: analyticsKeys.dashboards(orgId),
  });
  if (moved > 0) {
    toast.success(
      `Moved ${moved} ${moved === 1 ? "dashboard" : "dashboards"} from this browser to your account.`
    );
  }
  if (plan.skipped > 0) {
    toast.info(
      `${plan.skipped} more ${plan.skipped === 1 ? "dashboard" : "dashboards"} stayed in this browser: your plan has no room for ${plan.skipped === 1 ? "it" : "them"}.`
    );
  }
}

/**
 * Moves dashboards saved in this browser (before they lived on the server) to
 * the account, once per workspace. It marks the workspace done before it
 * writes anything, so a failure part-way never creates duplicates on the next
 * visit; the browser's copy is left untouched, so nothing is lost.
 */
export function useLocalDashboardImport(): void {
  const list = useDashboardList();
  const qc = useQueryClient();
  const started = useRef(false);
  const ready = list.data;

  useEffect(() => {
    const orgId = getSelectedOrganizationId();
    if (!ready || !orgId || started.current) return;
    started.current = true;
    try {
      if (window.localStorage.getItem(importedFlagKey(orgId))) return;
      window.localStorage.setItem(importedFlagKey(orgId), "1");
      const plan = planLocalImport(
        window.localStorage.getItem(legacyStorageKey(orgId)),
        ready.usage.limit,
        ready.usage.used
      );
      if (!plan.custom.length && !plan.builtIn.length && !plan.skipped) return;
      moveToAccount(orgId, plan, qc).catch(() => undefined);
    } catch {
      // Private mode or blocked storage: there is nothing to move.
    }
  }, [ready, qc]);
}
