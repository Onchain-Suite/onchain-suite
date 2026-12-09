"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";

import {
  contractIndexKeys,
  contractIndexQueries,
} from "../contract-index.queries";
import { contractIndexService } from "../contract-index.service";
import type {
  ContractIndexStartMode,
  ContractIndexView,
  ExplorerEvent,
} from "../contracts";
import {
  eventsFromParsedAbi,
  readLookupError,
  readPastedAbi,
} from "../utils/contract-index";
import { checkEvmAddress } from "../utils/evm-address";

/** How long typing must pause before the address is looked up. */
export const LOOKUP_DEBOUNCE_MS = 350;

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

/**
 * State for the single-contract Add contract form: chain and address, the
 * debounced explorer lookup (aborted when the address changes), the paste-ABI
 * fallback, the chosen events, the start block and the create call.
 */
export function useAddContract(orgId: string | null, enabled: boolean) {
  const queryClient = useQueryClient();
  const [chain, setChain] = useState("");
  const [addressInput, setAddressInput] = useState("");
  const [pastedText, setPastedText] = useState("");
  const [pastedEvents, setPastedEvents] = useState<ExplorerEvent[] | null>(
    null
  );
  const [pastedAbi, setPastedAbi] = useState<unknown[] | null>(null);
  const [deselected, setDeselected] = useState<ReadonlySet<string>>(new Set());
  const [startMode, setStartMode] =
    useState<ContractIndexStartMode>("deployment");
  const [startBlock, setStartBlock] = useState("");
  const [label, setLabel] = useState("");
  const [created, setCreated] = useState<ContractIndexView | null>(null);

  const chainsQuery = useQuery({
    ...contractIndexQueries.chains(orgId),
    enabled: enabled && Boolean(orgId),
  });
  const chains = useMemo(() => chainsQuery.data ?? [], [chainsQuery.data]);
  const effectiveChain =
    chain ||
    (chains.find((c) => c.slug === "eth-mainnet")?.slug ??
      chains[0]?.slug ??
      "");

  const addressCheck = useMemo(
    () => checkEvmAddress(addressInput),
    [addressInput]
  );
  const target = addressCheck.ok ? addressCheck.address : "";
  const debouncedTarget = useDebouncedValue(target, LOOKUP_DEBOUNCE_MS);
  const settled = debouncedTarget === target;

  const lookupQuery = useQuery({
    ...contractIndexQueries.lookup(orgId, effectiveChain, debouncedTarget),
    enabled: enabled && Boolean(orgId && effectiveChain && debouncedTarget),
  });
  const detail = settled ? lookupQuery.data : undefined;
  const problem =
    settled && lookupQuery.isError ? readLookupError(lookupQuery.error) : null;

  // A new contract starts with a clean slate: no pasted ABI, all events chosen.
  useEffect(() => {
    setPastedText("");
    setPastedEvents(null);
    setPastedAbi(null);
    setDeselected(new Set());
  }, [effectiveChain, target]);

  const parseMutation = useMutation({
    mutationFn: (abi: unknown[]) =>
      contractIndexService.parseAbi(abi, orgId ?? undefined),
    onSuccess: (parsed, abi) => {
      setPastedEvents(eventsFromParsedAbi(parsed));
      setPastedAbi(abi);
      setDeselected(new Set());
    },
  });

  const pasteCheck = useMemo(() => readPastedAbi(pastedText), [pastedText]);
  const readPasted = () => {
    if (pasteCheck.ok) parseMutation.mutate(pasteCheck.abi);
  };

  const events: ExplorerEvent[] = useMemo(
    () => detail?.events ?? pastedEvents ?? [],
    [detail, pastedEvents]
  );
  const selectedTopics = useMemo(
    () => events.map((e) => e.topic0).filter((t) => !deselected.has(t)),
    [events, deselected]
  );
  const toggleEvent = (topic0: string, on: boolean) =>
    setDeselected((prev) => {
      const next = new Set(prev);
      if (on) next.delete(topic0);
      else next.add(topic0);
      return next;
    });
  const setAllEvents = (on: boolean) =>
    setDeselected(on ? new Set() : new Set(events.map((e) => e.topic0)));

  const blockNumber = startBlock.trim() === "" ? NaN : Number(startBlock);
  const startBlockValid =
    startMode !== "block" ||
    (Number.isSafeInteger(blockNumber) && blockNumber >= 0);

  const createMutation = useMutation({
    mutationFn: () =>
      contractIndexService.create(
        {
          chain: effectiveChain,
          address: target,
          // The field shows the contract's name as its placeholder; left as
          // is, that name is the label, not nothing.
          label: [label, detail?.name ?? ""]
            .map((value) => value.trim())
            .find(Boolean),
          topics: selectedTopics,
          abi: detail ? undefined : (pastedAbi ?? undefined),
          startMode,
          startBlock: startMode === "block" ? blockNumber : undefined,
        },
        orgId ?? undefined
      ),
    onSuccess: (view) => {
      setCreated(view);
      queryClient
        .invalidateQueries({ queryKey: contractIndexKeys.indexes(orgId) })
        .catch(() => undefined);
    },
  });

  const canSubmit =
    Boolean(target && effectiveChain) &&
    (Boolean(detail) || Boolean(pastedEvents)) &&
    selectedTopics.length > 0 &&
    startBlockValid &&
    !createMutation.isPending;

  const reset = () => {
    setAddressInput("");
    setLabel("");
    setStartMode("deployment");
    setStartBlock("");
    setCreated(null);
    createMutation.reset();
    parseMutation.reset();
  };

  return {
    chains,
    chainsLoading: chainsQuery.isLoading,
    chainsError: chainsQuery.isError ? chainsQuery.error.message : null,
    chain: effectiveChain,
    setChain,
    addressInput,
    setAddressInput,
    addressCheck,
    looking: Boolean(target) && (!settled || lookupQuery.isFetching),
    detail,
    problem,
    retryLookup: () => lookupQuery.refetch(),
    pastedText,
    setPastedText,
    pasteCheck,
    readPasted,
    parsing: parseMutation.isPending,
    parseError: parseMutation.isError ? parseMutation.error.message : null,
    pastedEvents,
    events,
    selectedTopics,
    toggleEvent,
    setAllEvents,
    startMode,
    setStartMode,
    startBlock,
    setStartBlock,
    startBlockValid,
    label,
    setLabel,
    canSubmit,
    submit: () => createMutation.mutate(),
    submitting: createMutation.isPending,
    submitError: createMutation.isError ? createMutation.error : null,
    created,
    reset,
  };
}

export type AddContractState = ReturnType<typeof useAddContract>;
