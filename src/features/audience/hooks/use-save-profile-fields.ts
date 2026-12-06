"use client";

import {
  type QueryKey,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { audienceKeys } from "../audience.queries";
import type { AudienceProfile } from "../audience.service";
import { contactFieldsService } from "../contact-fields.service";
import type { ContactFieldValues } from "../contracts";
import { readFieldValues } from "../utils/contact-fields";

/** Shape the contacts page caches under `["audience","profiles",...]`. */
interface ProfilesPage {
  items: AudienceProfile[];
  meta: Record<string, unknown> | null;
}

const isProfilesPage = (v: unknown): v is ProfilesPage =>
  typeof v === "object" &&
  v !== null &&
  Array.isArray((v as { items?: unknown }).items);

const withFields = (
  page: unknown,
  profileId: string,
  apply: (prev: ContactFieldValues) => ContactFieldValues
): unknown => {
  if (!isProfilesPage(page)) return page;
  return {
    ...page,
    items: page.items.map((p) =>
      p.id === profileId
        ? { ...p, fields: apply(readFieldValues(p.fields)) }
        : p
    ),
  };
};

/**
 * Save a contact's field values with an optimistic write to every cached
 * contacts page (the table cell changes at once) and a rollback to the exact
 * snapshot if the server refuses. The caller keeps its own copy for the form
 * and rolls that back from the thrown error.
 */
export function useSaveProfileFields(profileId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: ContactFieldValues) =>
      contactFieldsService.updateProfileFields(profileId, patch),
    onMutate: async (patch) => {
      await qc.cancelQueries({ queryKey: audienceKeys.profilesAll() });
      const snapshot = qc.getQueriesData({
        queryKey: audienceKeys.profilesAll(),
      });
      qc.setQueriesData(
        { queryKey: audienceKeys.profilesAll() },
        (page: unknown) =>
          withFields(page, profileId, (prev) => ({ ...prev, ...patch }))
      );
      return { snapshot };
    },
    onError: (_e, _patch, ctx) => {
      for (const [key, data] of ctx?.snapshot ?? [])
        qc.setQueryData(key as QueryKey, data);
    },
    onSuccess: (res) => {
      // The server's answer has defaults re-applied to cleared keys.
      qc.setQueriesData(
        { queryKey: audienceKeys.profilesAll() },
        (page: unknown) => withFields(page, profileId, () => res.fields)
      );
    },
  });
}
