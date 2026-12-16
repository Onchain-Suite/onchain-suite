"use client";

import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { appsKeys } from "../apps.queries";
import type {
  LeadFormBody,
  WordPressEndpoint,
  WordPressFormsView,
} from "../contracts";
import { wordpressService } from "../wordpress.service";

/** Every WordPress read, under one prefix. */
export const wordpressKeys = {
  all: [...appsKeys.all, "wordpress"] as const,
  endpoint: (orgId: string | null) =>
    [...wordpressKeys.all, "endpoint", orgId] as const,
  forms: (orgId: string | null) =>
    [...wordpressKeys.all, "forms", orgId] as const,
};

const orgArg = (orgId: string | null) => orgId ?? undefined;

/** The endpoint read, shared by the panel and the Sources card's status.
 *  Null until the workspace creates one. */
export const wordpressEndpointQuery = (orgId: string | null) =>
  queryOptions({
    queryKey: wordpressKeys.endpoint(orgId),
    queryFn: ({ signal }) => wordpressService.endpoint(signal, orgArg(orgId)),
    retry: false,
    staleTime: 30_000,
  });

export function useWordPressEndpoint(orgId: string | null, enabled: boolean) {
  return useQuery({
    ...wordpressEndpointQuery(orgId),
    enabled: enabled && Boolean(orgId),
  });
}

export function useWordPressForms(orgId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: wordpressKeys.forms(orgId),
    queryFn: ({ signal }) => wordpressService.forms(signal, orgArg(orgId)),
    enabled: enabled && Boolean(orgId),
    retry: false,
    staleTime: 60_000,
  });
}

export interface SaveWordPressFormVars {
  formKey: string;
  body: LeadFormBody;
}

/** Every WordPress write. Endpoint changes are written straight into the
 *  cache; routing saves show at once and roll back on failure. */
export function useWordPressMutations(orgId: string | null) {
  const qc = useQueryClient();
  const endpointKey = wordpressKeys.endpoint(orgId);
  const formsKey = wordpressKeys.forms(orgId);

  const patchForms = async (
    patch: (v: WordPressFormsView) => WordPressFormsView
  ) => {
    await qc.cancelQueries({ queryKey: formsKey });
    const prev = qc.getQueryData<WordPressFormsView>(formsKey);
    qc.setQueryData<WordPressFormsView>(formsKey, (v) => (v ? patch(v) : v));
    return { prev };
  };
  const rollback = (ctx: { prev?: WordPressFormsView } | undefined) => {
    if (ctx?.prev) qc.setQueryData(formsKey, ctx.prev);
  };
  const putEndpoint = (e: WordPressEndpoint | null) =>
    qc.setQueryData(endpointKey, e);

  const create = useMutation({
    mutationFn: () => wordpressService.create(orgArg(orgId)),
    onSuccess: putEndpoint,
  });
  const rotate = useMutation({
    mutationFn: () => wordpressService.rotate(orgArg(orgId)),
    onSuccess: putEndpoint,
  });
  const remove = useMutation({
    mutationFn: () => wordpressService.remove(orgArg(orgId)),
    onSuccess: () => putEndpoint(null),
  });

  const saveDefault = useMutation({
    mutationFn: (body: LeadFormBody) =>
      wordpressService.saveDefault(body, orgArg(orgId)),
    onMutate: (body) =>
      patchForms((v) => ({ ...v, default: { ...v.default, ...body } })),
    onError: (_e, _v, ctx) => rollback(ctx),
    onSuccess: (rule) =>
      qc.setQueryData<WordPressFormsView>(formsKey, (v) =>
        v ? { ...v, default: rule } : v
      ),
  });

  // A form routed before its first submission (by the key a test showed)
  // is not in the list yet: the answer adds it.
  const saveForm = useMutation({
    mutationFn: ({ formKey, body }: SaveWordPressFormVars) =>
      wordpressService.saveForm(formKey, body, orgArg(orgId)),
    onMutate: ({ formKey, body }) =>
      patchForms((v) => ({
        ...v,
        forms: v.forms.map((f) =>
          f.formKey === formKey ? { ...f, ...body } : f
        ),
      })),
    onError: (_e, _v, ctx) => rollback(ctx),
    onSuccess: (form) =>
      qc.setQueryData<WordPressFormsView>(formsKey, (v) => {
        if (!v) return v;
        const known = v.forms.some((f) => f.formKey === form.formKey);
        return {
          ...v,
          forms: known
            ? v.forms.map((f) => (f.formKey === form.formKey ? form : f))
            : [...v.forms, form],
        };
      }),
  });

  return { create, rotate, remove, saveDefault, saveForm };
}
