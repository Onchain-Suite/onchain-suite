"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { appsKeys } from "../apps.queries";
import { connectionsKeys } from "../connections.queries";
import type {
  MetaLeadAdsFormBody,
  MetaLeadAdsFormList,
  MetaLeadAdsPage,
  MetaLeadAdsStatus,
} from "../contracts";
import { metaLeadAdsService } from "../meta-lead-ads.service";

/** Every Meta Lead Ads read, under one prefix so disconnect clears them all. */
export const metaLeadAdsKeys = {
  all: [...appsKeys.all, "meta-lead-ads"] as const,
  status: (orgId: string | null) =>
    [...metaLeadAdsKeys.all, "status", orgId] as const,
  pages: (orgId: string | null) =>
    [...metaLeadAdsKeys.all, "pages", orgId] as const,
  forms: (orgId: string | null) =>
    [...metaLeadAdsKeys.all, "forms", orgId] as const,
};

const orgArg = (orgId: string | null) => orgId ?? undefined;

/** The connection, its Pages' lead counts and whether to reconnect. A 4xx
 *  will not fix itself on retry, so it never retries. */
export function useMetaLeadAdsStatus(orgId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: metaLeadAdsKeys.status(orgId),
    queryFn: ({ signal }) => metaLeadAdsService.status(signal, orgArg(orgId)),
    enabled: enabled && Boolean(orgId),
    retry: false,
    staleTime: 30_000,
  });
}

/** Every Page the connected person manages. Off while a reconnect is due
 *  (the backend would answer 409). */
export function useMetaPages(orgId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: metaLeadAdsKeys.pages(orgId),
    queryFn: ({ signal }) => metaLeadAdsService.pages(signal, orgArg(orgId)),
    enabled: enabled && Boolean(orgId),
    retry: false,
    staleTime: 60_000,
  });
}

export function useMetaForms(orgId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: metaLeadAdsKeys.forms(orgId),
    queryFn: ({ signal }) => metaLeadAdsService.forms(signal, orgArg(orgId)),
    enabled: enabled && Boolean(orgId),
    retry: false,
    staleTime: 60_000,
  });
}

export interface MetaPageToggleVars {
  pageId: string;
  on: boolean;
}

export interface SaveMetaFormVars {
  formId: string;
  body: MetaLeadAdsFormBody;
}

/** Every Meta Lead Ads write. Toggling a Page flips its switch at once and
 *  rolls back on failure; the answer is the new status, written straight in,
 *  and the forms are read again (a new Page brings its forms). */
export function useMetaLeadAdsMutations(orgId: string | null) {
  const qc = useQueryClient();
  const statusKey = metaLeadAdsKeys.status(orgId);
  const pagesKey = metaLeadAdsKeys.pages(orgId);
  const formsKey = metaLeadAdsKeys.forms(orgId);

  const togglePage = useMutation({
    mutationFn: ({ pageId, on }: MetaPageToggleVars) =>
      on
        ? metaLeadAdsService.subscribe(pageId, orgArg(orgId))
        : metaLeadAdsService.unsubscribe(pageId, orgArg(orgId)),
    onMutate: async ({ pageId, on }) => {
      await qc.cancelQueries({ queryKey: pagesKey });
      const prev = qc.getQueryData<MetaLeadAdsPage[]>(pagesKey);
      qc.setQueryData<MetaLeadAdsPage[]>(pagesKey, (list) =>
        (list ?? []).map((p) =>
          p.pageId === pageId ? { ...p, subscribed: on } : p
        )
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(pagesKey, ctx.prev);
      qc.invalidateQueries({ queryKey: pagesKey });
    },
    onSuccess: (status: MetaLeadAdsStatus) => {
      qc.setQueryData(statusKey, status);
      qc.invalidateQueries({ queryKey: formsKey });
    },
  });

  const saveForm = useMutation({
    mutationFn: ({ formId, body }: SaveMetaFormVars) =>
      metaLeadAdsService.saveForm(formId, body, orgArg(orgId)),
    onMutate: async ({ formId, body }) => {
      await qc.cancelQueries({ queryKey: formsKey });
      const prev = qc.getQueryData<MetaLeadAdsFormList>(formsKey);
      qc.setQueryData<MetaLeadAdsFormList>(formsKey, (data) =>
        data
          ? {
              ...data,
              forms: data.forms.map((f) =>
                f.formId === formId ? { ...f, ...body } : f
              ),
            }
          : data
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(formsKey, ctx.prev);
    },
    onSuccess: (form) =>
      qc.setQueryData<MetaLeadAdsFormList>(formsKey, (data) =>
        data
          ? {
              ...data,
              forms: data.forms.map((f) =>
                f.formId === form.formId ? form : f
              ),
            }
          : data
      ),
  });

  const disconnect = useMutation({
    mutationFn: () => metaLeadAdsService.disconnect(orgArg(orgId)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: metaLeadAdsKeys.all });
      qc.invalidateQueries({ queryKey: connectionsKeys.all });
    },
  });

  return { togglePage, saveForm, disconnect };
}
