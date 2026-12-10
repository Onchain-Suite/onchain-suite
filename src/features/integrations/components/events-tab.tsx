"use client";

import {
  FlashIcon,
  PlusSignIcon,
  RefreshIcon,
  SourceCodeIcon,
  ViewIcon,
} from "@hugeicons/core-free-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { Segmented } from "@/components/page/segmented";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import { connectionsQueries } from "../connections.queries";
import { mergeContractRows } from "../utils/contract-rows";
import { contractsTile, productEventsTile } from "../utils/events";
import { ContractsView } from "./events/contracts-view";
import { EventsHealth } from "./events/events-health";
import { ProductEvents } from "./events/product-events";
import { contractIndexQueries } from "@/audience";
import { ImportContractsDialog } from "@/audience/client";
import { projectSettingsQueries } from "@/settings";

type View = "contracts" | "product";

/**
 * The Events tab (2.7): the inputs Loops and segments are built on. Health
 * stays on top; under it the two lists are views of the same space, switched
 * by a segmented control, each filling the window and scrolling inside its
 * own box. Indexed contracts come from project settings joined to their
 * event indexes (`GET /contracts/indexes`); product events from
 * `GET /events/catalog` (what arrived through the events API lately).
 */
export function EventsTab() {
  const { organizationId } = useAccountOrg();
  const queryClient = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [view, setView] = useState<View>("contracts");
  const enabled = Boolean(organizationId);

  const settingsQuery = useQuery({
    ...projectSettingsQueries.detail(organizationId),
    enabled,
  });

  const chainsQuery = useQuery({
    ...projectSettingsQueries.supportedChains(organizationId),
    enabled,
  });

  // Read here, not in the pane, so the health tile and the tab's count are
  // right before the Product events view is opened.
  const catalogQuery = useQuery({
    ...connectionsQueries.eventsCatalog(organizationId, "all"),
    enabled,
  });

  // Polls on its own while any index is pending or backfilling.
  const indexesQuery = useQuery({
    ...contractIndexQueries.indexes(organizationId),
    enabled,
  });

  const contracts = useMemo(
    () =>
      mergeContractRows(
        (settingsQuery.data?.contractAddresses ?? []).filter((c) => c.address),
        indexesQuery.data ?? []
      ),
    [settingsQuery.data, indexesQuery.data]
  );

  const chainLabel = useMemo(() => {
    const map = new Map((chainsQuery.data ?? []).map((c) => [c.slug, c.label]));
    return (slug?: string) => (slug ? (map.get(slug) ?? slug) : "-");
  }, [chainsQuery.data]);

  const eventCount = catalogQuery.data?.events.length;
  const refetchCatalog = catalogQuery.refetch;
  const health = useMemo(
    () => [
      {
        // Indexed means a real event index, so the tile waits for both lists.
        tile: contractsTile(
          settingsQuery.isError || indexesQuery.isError
            ? null
            : settingsQuery.isSuccess && indexesQuery.isSuccess
              ? contracts
              : undefined
        ),
        icon: FlashIcon,
        actions: [
          {
            label: "Show contracts",
            icon: ViewIcon,
            onSelect: () => setView("contracts"),
          },
          {
            label: "Add contract",
            icon: PlusSignIcon,
            onSelect: () => setAdding(true),
          },
        ],
      },
      {
        tile: productEventsTile(
          catalogQuery.isError ? null : catalogQuery.data
        ),
        icon: SourceCodeIcon,
        actions: [
          {
            label: "Show events",
            icon: ViewIcon,
            onSelect: () => setView("product"),
          },
          {
            label: "Refresh",
            icon: RefreshIcon,
            onSelect: () => {
              refetchCatalog().catch(() => undefined);
            },
          },
        ],
      },
    ],
    [
      settingsQuery.isError,
      settingsQuery.isSuccess,
      indexesQuery.isError,
      indexesQuery.isSuccess,
      contracts,
      catalogQuery.isError,
      catalogQuery.data,
      refetchCatalog,
    ]
  );

  const options = useMemo(
    () => [
      {
        key: "contracts" as const,
        label: settingsQuery.isSuccess
          ? `Indexed contracts · ${contracts.length}`
          : "Indexed contracts",
      },
      {
        key: "product" as const,
        label:
          eventCount === undefined
            ? "Product events"
            : `Product events · ${eventCount}`,
      },
    ],
    [settingsQuery.isSuccess, contracts.length, eventCount]
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3.5">
      <div className="shrink-0">
        <EventsHealth items={health} />
      </div>
      <Segmented
        className="shrink-0 self-start"
        label="Events to show"
        options={options}
        value={view}
        onChange={setView}
      />

      {view === "contracts" ? (
        <ContractsView
          contracts={contracts}
          isLoading={settingsQuery.isLoading}
          error={settingsQuery.isError ? settingsQuery.error.message : null}
          onRetry={() => settingsQuery.refetch()}
          chainLabel={chainLabel}
          onAdd={() => setAdding(true)}
        />
      ) : (
        <ProductEvents
          catalog={catalogQuery.data}
          isLoading={catalogQuery.isLoading}
          isRefreshing={catalogQuery.isFetching}
          onRefresh={() => catalogQuery.refetch()}
          error={catalogQuery.error ? catalogQuery.error.message : null}
        />
      )}

      <ImportContractsDialog
        open={adding}
        onOpenChange={(open) => {
          setAdding(open);
          // Adding one contract also tracks it in project settings.
          if (!open) {
            queryClient
              .invalidateQueries({
                queryKey:
                  projectSettingsQueries.detail(organizationId).queryKey,
              })
              .catch(() => undefined);
          }
        }}
        onImported={() => {
          queryClient
            .invalidateQueries({
              queryKey: projectSettingsQueries.detail(organizationId).queryKey,
            })
            .catch(() => undefined);
        }}
      />
    </div>
  );
}
