"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { audienceQueries } from "@/audience";
import { automationService } from "@/automation/automation.service";
import { BUILT_IN_CONDITION_EVENTS } from "@/automation/data/condition-events";
import type { ConditionCatalog } from "@/automation/types/condition-catalog";
import { toBuilderContactFields } from "@/automation/utils/builder-contact-fields";

/**
 * What a condition can be about: event names and contact fields. The events
 * query shares its key with the builder's trigger picker, so opening the
 * settings panel costs no extra request.
 */
export function useConditionCatalog(): ConditionCatalog {
  const eventsQuery = useQuery({
    queryKey: ["automations", "builder", "events-catalog"],
    queryFn: () => automationService.getEventsCatalog(),
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 300_000,
  });
  const fieldsQuery = useQuery({
    ...audienceQueries.contactFields(),
    select: toBuilderContactFields,
  });

  return useMemo(() => {
    const seen = new Set<string>();
    const events: ConditionCatalog["events"] = [];
    for (const e of BUILT_IN_CONDITION_EVENTS) {
      seen.add(e.value);
      events.push(e);
    }
    for (const name of eventsQuery.data ?? []) {
      if (seen.has(name)) continue;
      seen.add(name);
      events.push({ value: name, label: name, hint: "App event" });
    }
    // A failed read is treated like a missing route: no field picker, rather
    // than one that looks like the org has no fields.
    return { events, fields: fieldsQuery.data ?? null };
  }, [eventsQuery.data, fieldsQuery.data]);
}
