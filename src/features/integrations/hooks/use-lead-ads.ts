"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { appsQueries } from "../apps.queries";
import type {
  LeadAdsEndpoint,
  LeadAdsForm,
  LeadAdsFormBody,
} from "../contracts";
import { googleLeadAdsService } from "../google-lead-ads.service";
import {
  hasHeardFromGoogle,
  LEAD_ADS_WAIT_MS,
  leadAdsPollInterval,
} from "../utils/lead-ads";

/**
 * The workspace's Google Lead Ads webhook. While the person waits for
 * Google's "Send test data" it reads the endpoint every 5 seconds, for two
 * minutes at most, and stops as soon as anything arrives. `wait()` starts
 * (or restarts) that window: on create, on rotate and from "Check again".
 */
export function useLeadAdsEndpoint(orgId: string | null, enabled: boolean) {
  const qc = useQueryClient();
  const opts = appsQueries.leadAdsEndpoint(orgId);
  const [waitStartedAt, setWaitStartedAt] = useState<number | null>(null);

  const query = useQuery({
    ...opts,
    enabled: enabled && Boolean(orgId),
    refetchInterval: (q) =>
      leadAdsPollInterval(q.state.data, waitStartedAt, Date.now()),
  });

  // The interval only re-checks on a fetch; this ends the window on time so
  // "No test data yet" shows even when the last read was a moment early.
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    if (waitStartedAt === null) return;
    const t = setTimeout(
      () => setExpired(true),
      Math.max(0, waitStartedAt + LEAD_ADS_WAIT_MS - Date.now())
    );
    return () => clearTimeout(t);
  }, [waitStartedAt]);

  const startWait = () => {
    setExpired(false);
    setWaitStartedAt(Date.now());
  };

  // An endpoint that has never heard from Google starts in the waiting state.
  const { data } = query;
  useEffect(() => {
    if (data && !hasHeardFromGoogle(data) && waitStartedAt === null) {
      setExpired(false);
      setWaitStartedAt(Date.now());
    }
  }, [data, waitStartedAt]);

  const put = (next: LeadAdsEndpoint) => {
    qc.setQueryData(opts.queryKey, next);
    startWait();
  };

  const create = useMutation({
    mutationFn: () => googleLeadAdsService.create(orgId ?? undefined),
    onSuccess: put,
  });
  const rotate = useMutation({
    mutationFn: () => googleLeadAdsService.rotate(orgId ?? undefined),
    onSuccess: put,
  });
  const remove = useMutation({
    mutationFn: () => googleLeadAdsService.remove(orgId ?? undefined),
    onSuccess: () => {
      qc.setQueryData(opts.queryKey, null);
      setWaitStartedAt(null);
    },
  });

  const wait = () => {
    startWait();
    query.refetch();
  };

  return {
    query,
    wait,
    waiting: { started: waitStartedAt !== null, expired },
    create,
    rotate,
    remove,
  };
}

export interface SaveLeadAdsFormVars {
  formId: string;
  body: LeadAdsFormBody;
}

/** The forms Google has sent from, and saving where one's leads go. */
export function useLeadAdsForms(orgId: string | null, enabled: boolean) {
  const qc = useQueryClient();
  const opts = appsQueries.leadAdsForms(orgId);
  const query = useQuery({ ...opts, enabled: enabled && Boolean(orgId) });

  const save = useMutation({
    mutationFn: (vars: SaveLeadAdsFormVars) =>
      googleLeadAdsService.saveForm(vars.formId, vars.body, orgId ?? undefined),
    onMutate: async ({ formId, body }) => {
      await qc.cancelQueries({ queryKey: opts.queryKey });
      const prev = qc.getQueryData<LeadAdsForm[]>(opts.queryKey);
      qc.setQueryData<LeadAdsForm[]>(opts.queryKey, (list) =>
        (list ?? []).map((f) => (f.formId === formId ? { ...f, ...body } : f))
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(opts.queryKey, ctx.prev);
    },
    onSuccess: (form) =>
      qc.setQueryData<LeadAdsForm[]>(opts.queryKey, (list) =>
        (list ?? []).map((f) => (f.formId === form.formId ? form : f))
      ),
  });

  return { query, save };
}
