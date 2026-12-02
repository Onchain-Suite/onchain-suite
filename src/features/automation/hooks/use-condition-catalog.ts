"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { automationService } from "@/features/automation/automation.service";
import { contactFieldsService } from "@/features/automation/contact-fields.service";
import { BUILT_IN_CONDITION_EVENTS } from "@/features/automation/data/condition-events";
import type { ConditionCatalog } from "@/features/automation/types/condition-catalog";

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
    queryKey: ["automations", "builder", "contact-fields"],
    queryFn: ({ signal }) => contactFieldsService.list(signal),
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 300_000,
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
    return {
      events,
      fields: fieldsQuery.data ?? null,
      supportsConditions: Array.isArray(fieldsQuery.data),
    };
  }, [eventsQuery.data, fieldsQuery.data]);
}
