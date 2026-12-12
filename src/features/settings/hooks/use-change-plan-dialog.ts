"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";

import { billingKeys, useCurrentPlanSize } from "@/billing";

/**
 * Open state of the change-plan dialog, the size the workspace pays for now,
 * and what happens when a plan was chosen: the billing reads are refreshed and
 * the dialog closes.
 */
export function useChangePlanDialog() {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const current = useCurrentPlanSize();

  const onCompleted = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: billingKeys.all });
    setOpen(false);
  }, [queryClient]);

  return { open, setOpen, current, onCompleted };
}
