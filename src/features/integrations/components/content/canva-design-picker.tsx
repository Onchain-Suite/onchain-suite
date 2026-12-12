"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

import { NotAvailable } from "../apps/not-available";
import { ContentConnect } from "./content-gate";
import { ImportProgress } from "./import-progress";
import { appsKeys } from "@/integrations/apps.queries";
import { canvaService } from "@/integrations/canva.service";
import type { CanvaDesign } from "@/integrations/contracts";
import { useAbortableImport } from "@/integrations/hooks/use-abortable-import";
import { useConnections } from "@/integrations/hooks/use-connections";
import { useDebouncedValue } from "@/integrations/hooks/use-debounced-value";
import type { ContentImage } from "@/integrations/types/content-image";
import {
  isNotDeployed,
  isReconnectRequired,
  needsConnect,
} from "@/integrations/utils/connection-errors";
import { importFailure } from "@/integrations/utils/content-errors";

/** Search waits this long after the last keystroke. */
export const CANVA_SEARCH_DEBOUNCE_MS = 300;

export interface CanvaDesignPickerProps {
  onInsert: (image: ContentImage) => void;
  onBeforeLeave?: () => Promise<boolean>;
}

/**
 * Search Canva, pick a design and a page, export it. Typing waits 300ms and a
 * new search drops the one in flight (the query's signal aborts). The export
 * runs with a Cancel that aborts it.
 */
export function CanvaDesignPicker({
  onInsert,
  onBeforeLeave,
}: CanvaDesignPickerProps) {
  const { organizationId } = useConnections();
  const [text, setText] = useState("");
  const query = useDebouncedValue(text.trim(), CANVA_SEARCH_DEBOUNCE_MS);
  const [picked, setPicked] = useState<CanvaDesign | null>(null);
  const [page, setPage] = useState(1);
  const { state, run, cancel } = useAbortableImport((img) =>
    onInsert({ ...img, alt: picked?.title ?? img.name ?? "" })
  );

  const designs = useInfiniteQuery({
    queryKey: appsKeys.canvaDesigns(organizationId, query),
    queryFn: ({ pageParam, signal }) =>
      canvaService.designs(
        { query, continuation: pageParam },
        signal,
        organizationId ?? undefined
      ),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.continuation,
    retry: false,
    staleTime: 60_000,
  });

  const { error } = designs;
  if (error && isNotDeployed(error)) return <NotAvailable name="Canva" />;
  if (error && needsConnect(error)) {
    return (
      <ContentConnect
        id="canva"
        name="Canva"
        onBeforeLeave={onBeforeLeave}
        reconnect={isReconnectRequired(error)}
      />
    );
  }

  if (state.status === "running" && picked) {
    return (
      <ImportProgress
        label={`Exporting “${picked.title}” from Canva…`}
        onCancel={cancel}
      />
    );
  }

  const items = designs.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <div className="flex flex-col gap-3">
      <Input
        type="search"
        aria-label="Search your Canva designs"
        placeholder="Search your designs"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />

      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {importFailure(error).message}
        </p>
      ) : designs.isLoading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="aspect-[4/3] w-full rounded-lg" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          {query
            ? `No designs match “${query}”.`
            : "No designs in this Canva account yet."}
        </p>
      ) : (
        <ul
          aria-label="Canva designs"
          className="grid max-h-[50vh] grid-cols-2 gap-3 overflow-y-auto pr-1 sm:grid-cols-3"
        >
          {items.map((d) => (
            <li key={d.id}>
              <button
                type="button"
                aria-pressed={picked?.id === d.id}
                onClick={() => {
                  setPicked(d);
                  setPage(1);
                }}
                className="flex w-full flex-col gap-1.5 rounded-lg border border-border p-1.5 text-left transition-colors hover:bg-muted aria-pressed:border-primary aria-pressed:ring-2 aria-pressed:ring-primary/30"
              >
                <span className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-md bg-muted">
                  {d.thumbnailUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- short-lived Canva thumbnail, not worth the image optimizer
                    <img
                      src={d.thumbnailUrl}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="size-full object-cover"
                    />
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      No preview
                    </span>
                  )}
                </span>
                <span className="truncate px-0.5 text-xs text-foreground">
                  {d.title}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {designs.hasNextPage ? (
        <Button
          size="sm"
          variant="outline"
          className="self-center"
          disabled={designs.isFetchingNextPage}
          onClick={() => designs.fetchNextPage()}
        >
          {designs.isFetchingNextPage ? "Loading…" : "Load more"}
        </Button>
      ) : null}

      {state.status === "error" ? (
        <p className="text-sm text-destructive" role="alert">
          {state.message}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-3">
        <label className="mr-auto flex items-center gap-2 text-xs text-muted-foreground">
          Page
          <Input
            type="number"
            min={1}
            inputMode="numeric"
            className="h-8 w-16"
            value={page}
            disabled={!picked}
            onChange={(e) =>
              setPage(Math.max(1, Math.floor(Number(e.target.value)) || 1))
            }
          />
        </label>
        <Button
          size="sm"
          disabled={!picked}
          onClick={() => {
            if (!picked) return;
            run((signal) =>
              canvaService.export(
                picked.id,
                page,
                signal,
                organizationId ?? undefined
              )
            );
          }}
        >
          {state.status === "error" && state.retryable && picked
            ? "Try again"
            : picked
              ? `Import “${picked.title}”`
              : "Pick a design"}
        </Button>
      </div>
    </div>
  );
}
