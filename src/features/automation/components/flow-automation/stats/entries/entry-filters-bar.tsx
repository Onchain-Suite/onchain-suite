"use client";

import { useId } from "react";

import { DatePicker } from "@/components/ui/date-picker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { cn } from "@/lib/utils";

import { NoValue } from "@/automation/components/no-value";
import {
  isoToPickedDay,
  isoToPickedLastDay,
  pickedDayToIso,
  pickedLastDayToIso,
} from "@/automation/utils/chart-window";
import {
  clearEntryFilters,
  EMAIL_KIND_LABELS,
  EMAIL_KINDS,
  type EntryFilters,
  hasActiveEntryFilters,
  toggleEmailKind,
} from "@/automation/utils/entry-filters";
import {
  type FacetsView,
  formatFacetCount,
} from "@/automation/utils/entry-rows";

/** Radix Select reserves "" for "no value", so "any event" needs a token. */
const ANY_EVENT = "__any__";

const chipClass = (on: boolean) =>
  cn(
    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
    on
      ? "border-primary/40 bg-primary/10 text-link"
      : "border-border bg-background text-muted-foreground hover:bg-accent hover:text-accent-foreground"
  );

interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

/** Two-way toggle drawn as joined chips; `aria-pressed` on each half. */
function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: SegmentedProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex rounded-lg border border-border bg-background p-0.5"
    >
      {options.map((option) => {
        const on = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(option.value)}
            className={cn(
              "rounded-md px-2.5 py-1 text-xs font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
              on
                ? "bg-primary/10 text-link"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export interface EntryFiltersBarProps {
  filters: EntryFilters;
  facets: FacetsView;
  onChange: (next: EntryFilters) => void;
}

/**
 * Filters above the entries table. Counts come from the facets endpoint;
 * where it is missing (the older backend) chips show a dash instead of a count
 * and the event picker says there is nothing to pick.
 */
export function EntryFiltersBar({
  filters,
  facets,
  onChange,
}: EntryFiltersBarProps) {
  const fromDay = isoToPickedDay(filters.from);
  const lastDay = isoToPickedLastDay(filters.to);
  // Keep a previously chosen event selectable even if this window's facets
  // no longer list it, or the select would show a blank value.
  const eventLabelId = useId();
  const events: { name: string; contacts: number | null }[] =
    filters.event && !facets.events.some((e) => e.name === filters.event)
      ? [...facets.events, { name: filters.event, contacts: null }]
      : facets.events;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label="Rows"
          value={filters.groupBy}
          options={[
            { value: "entry", label: "Each enrolment" },
            { value: "contact", label: "Each person" },
          ]}
          onChange={(groupBy) => onChange({ ...filters, groupBy })}
        />
        {hasActiveEntryFilters(filters) ? (
          <button
            type="button"
            onClick={() => onChange(clearEntryFilters(filters))}
            className="text-xs font-medium text-link underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
          >
            Clear all filters
          </button>
        ) : null}
      </div>

      <div
        role="group"
        aria-label="Email type"
        className="flex flex-wrap items-center gap-1.5"
      >
        <span className="mr-1 text-xs text-muted-foreground">Email type</span>
        {EMAIL_KINDS.map((kind) => {
          const on = filters.emailKinds.includes(kind);
          return (
            <button
              key={kind}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(toggleEmailKind(filters, kind))}
              className={chipClass(on)}
            >
              {EMAIL_KIND_LABELS[kind]}
              <span className="tabular-nums opacity-70">
                {formatFacetCount(facets.emailKinds[kind]) ?? <NoValue />}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground" id={eventLabelId}>
            Did event
          </span>
          <Select
            value={filters.event ?? ANY_EVENT}
            onValueChange={(value) =>
              onChange({
                ...filters,
                event: value === ANY_EVENT ? null : value,
              })
            }
          >
            <SelectTrigger
              aria-labelledby={eventLabelId}
              className="h-8 w-[220px] text-xs"
            >
              <SelectValue placeholder="Any event" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY_EVENT}>Any event</SelectItem>
              {events.map((event) => (
                <SelectItem key={event.name} value={event.name}>
                  {event.name}
                  <span className="ml-2 tabular-nums text-muted-foreground">
                    {formatFacetCount(event.contacts) ?? <NoValue />}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {filters.event ? (
            <Segmented
              label="When"
              value={filters.eventScope}
              options={[
                { value: "after_entry", label: "after enrolling" },
                { value: "any", label: "any time" },
              ]}
              onChange={(eventScope) => onChange({ ...filters, eventScope })}
            />
          ) : facets.events.length === 0 ? (
            <span className="text-xs text-muted-foreground">
              No events recorded yet
            </span>
          ) : null}
        </div>

        <div
          role="group"
          aria-label="Enrolled between"
          className="flex items-center gap-2"
        >
          <span className="text-xs text-muted-foreground">Enrolled</span>
          <div className="w-[160px]">
            <DatePicker
              date={fromDay}
              placeholder="From date"
              disabledDates={(d) => (lastDay ? d > lastDay : false)}
              setDate={(d) =>
                onChange({ ...filters, from: d ? pickedDayToIso(d) : null })
              }
            />
          </div>
          <span className="text-xs text-muted-foreground">to</span>
          <div className="w-[160px]">
            <DatePicker
              date={lastDay}
              placeholder="To date"
              disabledDates={(d) => (fromDay ? d < fromDay : false)}
              setDate={(d) =>
                onChange({ ...filters, to: d ? pickedLastDayToIso(d) : null })
              }
            />
          </div>
        </div>
      </div>
    </div>
  );
}
