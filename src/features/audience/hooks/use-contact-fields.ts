"use client";

import {
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { useMyOrgRole } from "@/hooks/client/use-my-org-role";

import { contactFieldsService } from "../contact-fields.service";
import type {
  ContactFieldDefinition,
  CreateContactFieldInput,
  UpdateContactFieldInput,
} from "../contracts";

interface UpdateContactFieldVars {
  id: string;
  input: UpdateContactFieldInput;
}

/** One stable empty list, so `fields` is a safe memo/effect dependency. */
const NO_FIELDS: ContactFieldDefinition[] = [];

export const CONTACT_FIELDS_KEY = ["audience", "contact-fields"] as const;
/** Prefix of every contacts-table page query (see pages/index.tsx). */
export const AUDIENCE_PROFILES_KEY = ["audience", "profiles"] as const;

/**
 * The org's field definitions. `supported` is false while loading, after a
 * 404 (backend without the feature) and after any other failed read, so
 * columns and the detail section stay hidden instead of erroring; the
 * settings manager reads `query.isError` itself to offer a retry.
 */
export function useContactFields() {
  const query = useQuery({
    queryKey: CONTACT_FIELDS_KEY,
    queryFn: () => contactFieldsService.list(),
    retry: false,
    staleTime: 60_000,
  });
  const fields = query.data ?? NO_FIELDS;
  return {
    query,
    fields,
    supported: Array.isArray(query.data),
    /** Resolved and known to be absent on this backend. */
    unsupported: query.data === null,
  };
}

/** Reads are VIEWER+; definition and value writes are ADMIN+. */
export function useCanEditContactFields(): boolean {
  const { role } = useMyOrgRole();
  return role === "OWNER" || role === "ADMIN";
}

/**
 * A definition change can add, drop or retype a column, and changes the
 * defaults applied to `include=fields` rows, so the contacts pages refetch.
 */
const invalidateAll = (qc: QueryClient) =>
  Promise.all([
    qc.invalidateQueries({ queryKey: CONTACT_FIELDS_KEY }),
    qc.invalidateQueries({ queryKey: AUDIENCE_PROFILES_KEY }),
  ]);

export function useContactFieldMutations() {
  const qc = useQueryClient();

  const create = useMutation({
    mutationFn: (input: CreateContactFieldInput) =>
      contactFieldsService.create(input),
    onSuccess: () => invalidateAll(qc),
  });

  const update = useMutation({
    mutationFn: ({ id, input }: UpdateContactFieldVars) =>
      contactFieldsService.update(id, input),
    onSuccess: () => invalidateAll(qc),
  });

  const remove = useMutation({
    mutationFn: (id: string) => contactFieldsService.remove(id),
    onSuccess: () => invalidateAll(qc),
  });

  // Reorder is optimistic: the list moves on click and snaps back if the
  // server refuses.
  const reorder = useMutation({
    mutationFn: (ids: string[]) => contactFieldsService.reorder(ids),
    onMutate: async (ids) => {
      await qc.cancelQueries({ queryKey: CONTACT_FIELDS_KEY });
      const previous = qc.getQueryData<ContactFieldDefinition[] | null>(
        CONTACT_FIELDS_KEY
      );
      if (previous) {
        const byId = new Map(previous.map((f) => [f.id, f]));
        const next = ids.flatMap((id, position) => {
          const f = byId.get(id);
          return f ? [{ ...f, position }] : [];
        });
        qc.setQueryData(CONTACT_FIELDS_KEY, next);
      }
      return { previous };
    },
    onError: (_e, _ids, ctx) => {
      if (ctx?.previous !== undefined)
        qc.setQueryData(CONTACT_FIELDS_KEY, ctx.previous);
    },
    onSuccess: (res) => {
      if (res.fields.length > 0)
        qc.setQueryData(CONTACT_FIELDS_KEY, res.fields);
      return qc.invalidateQueries({ queryKey: AUDIENCE_PROFILES_KEY });
    },
  });

  return { create, update, remove, reorder };
}
