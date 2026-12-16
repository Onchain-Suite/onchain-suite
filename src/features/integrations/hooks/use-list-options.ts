"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { audienceQueries } from "@/audience";

export interface ListOption {
  id: string;
  name: string;
}

/** The workspace's lists, as the choices a lead routing rule offers. */
export function useListOptions(orgId: string | null): ListOption[] {
  const query = useQuery(audienceQueries.segments({ limit: 100 }, orgId));
  return useMemo(
    () => (query.data ?? []).map((s) => ({ id: s.id, name: s.name })),
    [query.data]
  );
}
