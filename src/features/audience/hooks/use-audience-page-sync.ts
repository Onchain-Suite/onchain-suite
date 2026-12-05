"use client";

import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import { audienceService } from "../audience.service";
import {
  AUDIENCE_OVERVIEW_KEY,
  AUDIENCE_SEGMENTS_KEY,
  AUDIENCE_SYNC_KEY,
  JOB_POLL_INTERVAL_MS,
} from "../constants/audience-page";
import { finiteNumber, isSyncSettled } from "../utils/audience-page-totals";
import { AUDIENCE_PROFILES_KEY } from "./use-contact-fields";

/** Polls `GET /audience/sync` for one job until it completes or fails. */
const audiencePageSyncStatus = (jobId: string | null) =>
  queryOptions({
    queryKey: [...AUDIENCE_SYNC_KEY, jobId] as const,
    enabled: Boolean(jobId),
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: () => audienceService.getSyncStatus(jobId ?? undefined),
    refetchInterval: (q) =>
      isSyncSettled(String(q.state.data?.state ?? ""))
        ? false
        : JOB_POLL_INTERVAL_MS,
  });

/** "Find new wallets": enqueue (202), then poll the job and refresh on finish. */
export function useAudiencePageSync() {
  const queryClient = useQueryClient();
  // Set once POST /audience/sync accepts, cleared when the job settles.
  const [jobId, setJobId] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () => audienceService.syncWallets(),
    onSuccess: (res) => {
      setJobId(typeof res?.jobId === "string" ? res.jobId : null);
      toast.success("Looking for new wallets from your contracts…");
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : "Failed to start sync"),
  });

  const statusQuery = useQuery(audiencePageSyncStatus(jobId));
  const state = String(statusQuery.data?.state ?? "");
  const progress = Math.max(
    0,
    Math.min(100, Math.round(finiteNumber(statusQuery.data?.progress) ?? 0))
  );
  const syncing = Boolean(jobId) && !isSyncSettled(state);

  // When the sync finishes, refresh the audience data and clear the job.
  useEffect(() => {
    if (!jobId) return;
    if (state === "completed") {
      queryClient.invalidateQueries({ queryKey: AUDIENCE_PROFILES_KEY });
      queryClient.invalidateQueries({ queryKey: AUDIENCE_OVERVIEW_KEY });
      queryClient.invalidateQueries({ queryKey: AUDIENCE_SEGMENTS_KEY });
      toast.success("Wallet sync complete.");
      setJobId(null);
    } else if (state === "failed") {
      toast.error("Wallet sync failed. Try again.");
      setJobId(null);
    }
  }, [jobId, state, queryClient]);

  const start = useStableCallback(() => mutation.mutate());

  return { start, syncing, progress, pending: mutation.isPending };
}
