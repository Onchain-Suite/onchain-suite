"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { contractIndexKeys } from "../contract-index.queries";
import { contractIndexService } from "../contract-index.service";
import type { ContractIndexAction, ContractIndexView } from "../contracts";
import {
  applyIndexAction,
  indexActionErrorMessage,
  replaceIndex,
} from "../utils/contract-index-retry";

interface Variables {
  action: ContractIndexAction;
  indexId: string;
}

/**
 * Stop, resume or retry one index. The cached list flips at once (optimistic)
 * and rolls back if the server refuses; the server's answer then replaces the
 * guess, and only the indexes list is re-read. Each row owns one of these, so
 * a pending stop on one contract never disables the buttons of another.
 */
export function useContractIndexAction(orgId: string | null) {
  const queryClient = useQueryClient();
  const key = contractIndexKeys.indexes(orgId);

  const mutation = useMutation({
    mutationFn: ({ action, indexId }: Variables) =>
      contractIndexService[action](indexId, orgId ?? undefined),
    onMutate: async ({ action, indexId }) => {
      // A poll landing mid-mutation would overwrite the optimistic row.
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<ContractIndexView[]>(key);
      queryClient.setQueryData<ContractIndexView[]>(key, (list) =>
        replaceIndex(list, indexId, (index) => applyIndexAction(index, action))
      );
      return { previous };
    },
    onError: (_error, _vars, context) => {
      if (context?.previous !== undefined) {
        queryClient.setQueryData(key, context.previous);
      }
    },
    onSuccess: (view) => {
      queryClient.setQueryData<ContractIndexView[]>(key, (list) =>
        replaceIndex(list, view.id, () => view)
      );
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: key }).catch(() => undefined);
    },
  });

  return {
    run: (action: ContractIndexAction, indexId: string) =>
      mutation.mutate({ action, indexId }),
    /** The action in flight, or null. */
    pending: mutation.isPending ? (mutation.variables?.action ?? null) : null,
    /** The answer of the last action, for a view not in the cached list. */
    result: mutation.data ?? null,
    error:
      mutation.isError && mutation.variables
        ? indexActionErrorMessage(mutation.error, mutation.variables.action)
        : null,
  };
}

export type ContractIndexActionState = ReturnType<
  typeof useContractIndexAction
>;
