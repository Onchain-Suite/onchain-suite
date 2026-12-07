"use client";

import { useQuery } from "@tanstack/react-query";

import { audienceQueries } from "@/audience";
import type { ContactFieldDefinition } from "@/automation/contracts";
import { toBuilderContactFields } from "@/automation/utils/builder-contact-fields";

export interface TriggerContactFields {
  pending: boolean;
  /** `null` when this backend has no contact fields, told apart from loading. */
  fields: ContactFieldDefinition[] | null;
}

/**
 * The contact fields a "field changed" trigger can watch. Same key as
 * `useConditionCatalog`, so the goal panel and this share one read.
 */
export function useTriggerContactFields(): TriggerContactFields {
  const query = useQuery({
    ...audienceQueries.contactFields(),
    select: toBuilderContactFields,
  });
  return { pending: query.isPending, fields: query.data ?? null };
}
