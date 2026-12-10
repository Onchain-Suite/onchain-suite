"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { contractIndexKeys } from "../contract-index.queries";
import { contractIndexService } from "../contract-index.service";
import type {
  ContractIndexDeleteResult,
  ContractIndexView,
} from "../contracts";
import {
  isDeleteResult,
  isIndexAlreadyGone,
  NOT_DELETED_MESSAGE,
  removedMessage,
  removeIndexErrorMessage,
  withoutIndex,
} from "../utils/contract-index-remove";
import { campaignKeys } from "@/campaigns";
import { projectSettingsQueries } from "@/settings";

/**
 * Remove one index: DELETE, which permanently deletes the index and its
 * events. The row leaves the cached list at once (optimistic) and comes back
 * if the server refuses; a 404 means it was already gone, which is success.
 *
 * Re-read after: the indexes list; project settings, because the contract
 * leaves tracked contracts when this index is what tracked it (the Events
 * tab's rows); and campaign lift, the one screen whose numbers read these
 * events (`onchain_action` goals). The callbacks live on the mutation, not on
 * `mutate`, so they still run when the row that started it unmounts.
 */
export function useRemoveContractIndex(orgId: string | null) {
  const queryClient = useQueryClient();
  const key = contractIndexKeys.indexes(orgId);

  const mutation = useMutation({
    mutationFn: async (
      index: ContractIndexView
    ): Promise<ContractIndexDeleteResult | null> => {
      let result: unknown;
      try {
        result = await contractIndexService.remove(
          index.id,
          orgId ?? undefined
        );
      } catch (error) {
        if (isIndexAlreadyGone(error)) return null;
        throw error;
      }
      // Fail loudly (and roll the row back) rather than claim a delete the
      // server did not do.
      if (!isDeleteResult(result)) throw new Error(NOT_DELETED_MESSAGE);
      return result;
    },
    onMutate: async (index) => {
      // A poll landing mid-mutation would put the row back.
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<ContractIndexView[]>(key);
      queryClient.setQueryData<ContractIndexView[]>(key, (list) =>
        withoutIndex(list, index.id)
      );
      return { previous };
    },
    onError: (error, _index, context) => {
      if (context?.previous !== undefined) {
        queryClient.setQueryData(key, context.previous);
      }
      toast.error(removeIndexErrorMessage(error));
    },
    onSuccess: (result, index) => {
      toast.success(removedMessage(index, result));
    },
    onSettled: () => {
      for (const queryKey of [
        key,
        projectSettingsQueries.detail(orgId).queryKey,
        [...campaignKeys.all, "lift"] as const,
      ]) {
        queryClient.invalidateQueries({ queryKey }).catch(() => undefined);
      }
    },
  });

  return {
    remove: (index: ContractIndexView) => mutation.mutate(index),
    pending: mutation.isPending,
    /** The id of the index whose remove finished, with its answer. */
    removed: mutation.isSuccess
      ? { id: mutation.variables.id, result: mutation.data }
      : null,
  };
}

export type RemoveContractIndexState = ReturnType<
  typeof useRemoveContractIndex
>;
