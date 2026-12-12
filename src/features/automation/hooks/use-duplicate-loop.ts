"use client";

import { useRouter } from "next/navigation";

import { useDuplicateAutomation } from "./use-automations";

/**
 * Duplicates a Loop from the list. A copy is made to be changed, so it opens
 * in the builder straight away.
 */
export function useDuplicateLoop() {
  const router = useRouter();
  const duplicate = useDuplicateAutomation((id) =>
    router.push(`/automations/${id}`)
  );
  return {
    duplicate: duplicate.mutate,
    duplicatingId: duplicate.isPending ? (duplicate.variables ?? null) : null,
  };
}
