"use client";

import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";

import { EntriesTable } from "./entries-table";
import { EntryFiltersBar } from "./entry-filters-bar";
import { WindowPill } from "./window-pill";
import {
  clearEntryFilters,
  type EntryFilters,
  hasActiveEntryFilters,
} from "@/automation/utils/entry-filters";
import type { EntryPage, FacetsView } from "@/automation/utils/entry-rows";

interface EmptyBoxProps {
  title: string;
  body: string;
  action?: ReactNode;
}

function EmptyBox({ title, body, action }: EmptyBoxProps) {
  return (
    <div className="flex min-h-[200px] items-center justify-center rounded-2xl border border-dashed border-border/70 bg-muted/20 px-6 py-8 text-center">
      <div>
        <div className="text-sm font-medium text-foreground">{title}</div>
        <div className="mt-2 text-sm leading-6 text-muted-foreground">
          {body}
        </div>
        {action ? <div className="mt-4">{action}</div> : null}
      </div>
    </div>
  );
}

export interface EntriesSectionProps {
  filters: EntryFilters;
  onFiltersChange: (next: EntryFilters) => void;
  facets: FacetsView;
  entries: EntryPage;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  /** The backend's reason, e.g. a 400 naming the bad parameter. */
  errorMessage?: string | null;
  onRetry: () => void;
  onPageChange: (page: number) => void;
}

/** The filterable entries list under the chart. */
export function EntriesSection({
  filters,
  onFiltersChange,
  facets,
  entries,
  isLoading,
  isFetching,
  isError,
  errorMessage = null,
  onRetry,
  onPageChange,
}: EntriesSectionProps) {
  const filtered = hasActiveEntryFilters(filters);
  const narrowed = filtered || filters.groupBy === "contact";
  const clear = () => onFiltersChange(clearEntryFilters(filters));
  const { rows, page, totalPages } = entries;

  let body: ReactNode;
  if (isError) {
    body = (
      <EmptyBox
        title="Couldn't load entries"
        body={
          errorMessage
            ? `${errorMessage}. Your filters are kept.`
            : "Something went wrong fetching this list. Your filters are kept."
        }
        action={
          <Button variant="outline" size="sm" onClick={onRetry}>
            Try again
          </Button>
        }
      />
    );
  } else if (isLoading) {
    body = (
      <div
        role="status"
        className="flex min-h-[200px] items-center justify-center text-sm text-muted-foreground"
      >
        Loading entries…
      </div>
    );
  } else if (rows.length === 0) {
    body = filtered ? (
      <EmptyBox
        title="No entries match these filters"
        body="Try a wider date range, fewer email types, or a different event."
        action={
          <Button variant="outline" size="sm" onClick={clear}>
            Clear filters
          </Button>
        }
      />
    ) : (
      <EmptyBox
        title="No entries yet"
        body="Wallets appear here as they enter the flow."
      />
    );
  } else {
    body = (
      <EntriesTable
        rows={rows}
        groupBy={filters.groupBy}
        showMatchedEvent={filters.event !== null}
      />
    );
  }

  return (
    <section
      aria-label="Entries"
      aria-busy={isFetching}
      className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold">Entries</h3>
        <WindowPill
          window={filters}
          onClear={() => onFiltersChange({ ...filters, from: null, to: null })}
        />
      </div>

      <EntryFiltersBar
        filters={filters}
        facets={facets}
        onChange={onFiltersChange}
      />

      {narrowed && !isLoading && !isError && !entries.filtersApplied ? (
        <p
          role="note"
          className="mt-3 rounded-lg bg-muted/40 px-3 py-2 text-xs text-muted-foreground"
        >
          This server does not support entry filters yet, so the list below
          shows every enrolment.
        </p>
      ) : null}

      <div
        className={`mt-4 transition-opacity motion-reduce:transition-none ${
          isFetching && !isLoading ? "opacity-60" : ""
        }`}
      >
        {body}
      </div>

      {rows.length > 0 && totalPages !== null && totalPages > 1 ? (
        <nav
          aria-label="Entries pages"
          className="mt-4 flex items-center justify-end gap-3 text-xs text-muted-foreground"
        >
          <span className="tabular-nums">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1 || isFetching}
            onClick={() => onPageChange(page - 1)}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages || isFetching}
            onClick={() => onPageChange(page + 1)}
          >
            Next
          </Button>
        </nav>
      ) : null}
    </section>
  );
}
