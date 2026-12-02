"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { contactFieldsService } from "@/features/automation/contact-fields.service";
import {
  type ProtocolTemplate,
  protocolTemplates,
} from "@/features/automation/data/protocol-templates";
import { templatesForBackend } from "@/features/automation/utils/template-availability";

/**
 * The template gallery for this workspace's backend. A template whose waits
 * need v2.5 (custom events) is left out until `GET /contact-fields` answers,
 * so it is also hidden while that is loading or when it 404s: offering it and
 * taking it back is worse than showing it a moment late. Shares its query key
 * with `useConditionCatalog`, so it costs no extra request in the builder.
 */
export function useProtocolTemplates(): ProtocolTemplate[] {
  const fieldsQuery = useQuery({
    queryKey: ["automations", "builder", "contact-fields"],
    queryFn: ({ signal }) => contactFieldsService.list(signal),
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 300_000,
  });
  const supportsConditions = Array.isArray(fieldsQuery.data);
  return useMemo(
    () => templatesForBackend(protocolTemplates, supportsConditions),
    [supportsConditions]
  );
}
