"use client";

import { FlashIcon, PlusSignIcon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { EventsPane } from "./events-pane";
import { EventsEmpty, EventsRow, EventsTable } from "./events-table";
import { ContractIndexCell } from "@/audience/client";
import type { IndexedContractRow } from "@/integrations/utils/contract-rows";
import { shortAddress } from "@/integrations/utils/events";

export interface ContractsViewProps {
  /** Tracked contracts joined to their event indexes. */
  contracts: IndexedContractRow[];
  isLoading: boolean;
  /** Why the contracts could not be read, or null. */
  error: string | null;
  onRetry: () => void;
  /** A chain's name from its key. */
  chainLabel: (slug?: string) => string;
  onAdd: () => void;
}

/** The contracts we index: where every on-chain trigger comes from. */
export function ContractsView({
  contracts,
  isLoading,
  error,
  onRetry,
  chainLabel,
  onAdd,
}: ContractsViewProps) {
  return (
    <EventsPane
      icon={FlashIcon}
      title="Indexed contracts"
      blurb="Every on-chain trigger comes from here. A contract we do not index is a wallet we cannot segment, score or message about."
      action={
        <Button size="sm" onClick={onAdd}>
          <Icon icon={PlusSignIcon} className="mr-1.5 size-4" />
          Add contract
        </Button>
      }
    >
      {isLoading ? (
        <div className="flex flex-col gap-2" aria-hidden="true">
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
      ) : error ? (
        <EventsEmpty>
          <span className="flex flex-wrap items-center justify-center gap-3">
            Your contracts did not load: {error}
            <Button variant="outline" size="sm" onClick={onRetry}>
              Retry
            </Button>
          </span>
        </EventsEmpty>
      ) : contracts.length === 0 ? (
        <EventsEmpty>
          No contracts indexed yet. Add one and its holders become an audience,
          and its mints and swaps can start Loops. Everything else works without
          it.
        </EventsEmpty>
      ) : (
        <EventsTable
          columns="minmax(0,2fr) minmax(0,1fr) minmax(0,1.6fr)"
          head={
            <>
              <span>Contract</span>
              <span>Chain</span>
              <span>Indexing</span>
            </>
          }
        >
          {contracts.map((c) => (
            <EventsRow key={c.key}>
              <span className="flex min-w-0 flex-col gap-0.5">
                <b className="truncate text-[13.5px] font-medium text-foreground">
                  {c.label ?? shortAddress(c.address)}
                </b>
                {c.label ? (
                  <span className="truncate font-mono text-[11.5px] text-ink-tertiary">
                    {shortAddress(c.address)}
                  </span>
                ) : null}
              </span>
              <span className="truncate">{chainLabel(c.chain)}</span>
              <ContractIndexCell index={c.index} />
            </EventsRow>
          ))}
        </EventsTable>
      )}
    </EventsPane>
  );
}
