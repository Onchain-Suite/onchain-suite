"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { normalizeNamed } from "../utils/form-builder-fields";
import { audienceQueries } from "@/audience";
import { automationService } from "@/automation";

// No `automationQueries` exists in the automation feature yet, so the key
// lives here until it does (first segment is the registered "forms" domain).
const FORM_AUTOMATIONS_KEY = ["forms", "automations"] as const;

/** Lists + automations for the Settings dropdowns. */
export function useFormBuilderOptions(automationsEnabled: boolean) {
  const listsQuery = useQuery(audienceQueries.segments({ limit: 100 }));
  const lists = useMemo(
    () => (listsQuery.data ?? []).map((s) => ({ id: s.id, name: s.name })),
    [listsQuery.data]
  );
  const automationsQuery = useQuery({
    queryKey: FORM_AUTOMATIONS_KEY,
    queryFn: () => automationService.listAutomations({ limit: 100 }),
    staleTime: 60_000,
    retry: false,
    enabled: automationsEnabled,
  });
  const automations = useMemo(
    () => normalizeNamed(automationsQuery.data),
    [automationsQuery.data]
  );
  return { lists, automations };
}
