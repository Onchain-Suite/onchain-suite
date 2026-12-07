"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { automationService } from "../automation.service";
import { automationBuilderKeys } from "../automation-builder.queries";
import {
  inspectInterface,
  interfaceFamily,
} from "../utils/contract-interface-check";

export interface UseContractInterfaceParams {
  chain: string;
  address: string;
  organizationId?: string;
  onOpenChange: (open: boolean) => void;
  /**
   * Called after a successful save. The hook invalidates its own lookup, but
   * it cannot know what ELSE went stale - the builder's event list is keyed on
   * the trigger as well as the address.
   */
  onSubmitted?: () => void;
}

/**
 * The paste-an-ABI/IDL dialog: the text, the live local check, the save and
 * the reformat. Saving is only possible while the local check passes.
 */
export function useContractInterface({
  chain,
  address,
  organizationId,
  onOpenChange,
  onSubmitted,
}: UseContractInterfaceParams) {
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const family = interfaceFamily(chain);
  const check = useMemo(() => inspectInterface(text, family), [text, family]);

  const submit = useMutation({
    mutationFn: () =>
      automationService.submitContractInterface(
        {
          chain,
          address,
          // The value the check validated. Re-parsing here would be a second
          // parse of the same text, and only one of the two would be the one
          // the user was shown a verdict on.
          artifact: check.state === "valid" ? check.value : null,
          family,
        },
        organizationId
      ),
    onSuccess: (result) => {
      toast.success(
        `Interface saved: ${result.events.length} event${
          result.events.length === 1 ? "" : "s"
        } named. It now applies to everyone watching this contract.`
      );
      queryClient
        .invalidateQueries({
          queryKey: automationBuilderKeys.contractInterface(chain, address),
        })
        .catch(() => undefined);
      onSubmitted?.();
      onOpenChange(false);
      setText("");
    },
    onError: (error: unknown) =>
      toast.error(
        error instanceof Error ? error.message : "Could not save that interface"
      ),
  });

  /**
   * Reformat in place - the fastest way to see where a paste went wrong, and
   * for a JS literal it also rewrites the text as the JSON that will actually
   * be stored. Showing that conversion beats describing it.
   */
  const format = () => {
    if (check.state !== "valid") return;
    setText(JSON.stringify(check.value, null, 2));
  };

  return {
    text,
    setText,
    family,
    check,
    format,
    save: () => submit.mutate(),
    saving: submit.isPending,
  };
}
