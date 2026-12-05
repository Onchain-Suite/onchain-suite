"use client";

import {
  ArrowDown02Icon,
  ArrowUp02Icon,
  UnfoldMoreIcon,
} from "@hugeicons/core-free-icons";
import type {
  Column,
  ColumnDef,
  ColumnPinningState,
} from "@tanstack/react-table";

import { Icon } from "@/components/common";
import type { DataGridFeatures } from "@/components/reui/data-grid/data-grid";
import { DataGridColumnHeader } from "@/components/reui/data-grid/data-grid-column-header";
import { DataGridTableRowSelectAll } from "@/components/reui/data-grid/data-grid-table";

import { cn } from "@/lib/utils";

import { ContactFieldValueText } from "../fields/contact-field-value";
import { StageBadge } from "../stage-badge";
import { ContactCell } from "./contact-cell";
import {
  HealthCell,
  LastSeenCell,
  ReachCell,
  TagsCell,
  ValueCell,
} from "./contact-cells";
import { ActionsCell, RowSelectCell } from "./row-actions";
import type { ContactFieldDefinition } from "@/audience/contracts";
import type { ContactRow } from "@/audience/utils/contact-row";

export type ContactColumn = ColumnDef<DataGridFeatures, ContactRow>;
type HeaderColumn = Column<DataGridFeatures, ContactRow, unknown>;

/**
 * The checkbox and row-menu columns hold their places at the two ends: pinning
 * is used as an ordering lock (pin controls stay off), so they take no grip
 * and can't be dragged past.
 */
export const CONTROL_COLUMN_PINNING: ColumnPinningState = {
  start: ["select"],
  end: ["actions"],
};

/** Column ids end up in CSS variable names, so keep them to safe characters. */
export const fieldColumnId = (fieldId: string) =>
  `field-${fieldId.replace(/[^A-Za-z0-9_-]/g, "_")}`;

const END_CELL = "text-end";

/** A figure column's title ends where its figures end. */
function EndTitle({ column }: { column: HeaderColumn }) {
  return (
    <div className="-me-2 flex min-w-0 flex-1 justify-end">
      <DataGridColumnHeader column={column} visibility />
    </div>
  );
}

const SORT_LABEL = {
  desc: "Sorted by portfolio value, highest first. Sort lowest first",
  asc: "Sorted by portfolio value, lowest first. Clear sort",
  none: "Sort by portfolio value",
} as const;

interface ValueHeaderProps {
  sortDir: "asc" | "desc" | null;
  onCycleSort: () => void;
}

/**
 * Value sorts on the server (the page owns the direction), so its header is
 * its own button rather than the grid's client-side sort.
 */
function ValueHeader({ sortDir, onCycleSort }: ValueHeaderProps) {
  return (
    <div className="-me-2 flex min-w-0 flex-1 justify-end">
      <button
        type="button"
        onClick={onCycleSort}
        aria-label={SORT_LABEL[sortDir ?? "none"]}
        title="Portfolio value: what the wallet holds in USD at its last enrichment. Not estimated lifetime value. * means partial: a chain's data was older than 90 days. A dash means it has not been enriched yet."
        className={cn(
          "inline-flex h-6 items-center gap-1.5 rounded-lg px-2 text-[0.8125rem] font-normal text-secondary-foreground/80 transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none",
          sortDir && "text-foreground"
        )}
      >
        Portfolio
        <Icon
          icon={
            sortDir === "desc"
              ? ArrowDown02Icon
              : sortDir === "asc"
                ? ArrowUp02Icon
                : UnfoldMoreIcon
          }
          className={cn("size-3.25", !sortDir && "opacity-60")}
        />
      </button>
    </div>
  );
}

export interface BuildContactColumnsParams {
  fieldColumns: ContactFieldDefinition[];
  sortDir: "asc" | "desc" | null;
  onCycleSort: () => void;
}

/**
 * Every column of the contacts grid. Cells read their handlers from
 * ContactRowActionsProvider, so this only rebuilds when the sort direction or
 * the org's table fields change. Contact fields shown in the table follow
 * Last seen; they are not sortable, as the backend cannot sort by them yet
 * and sorting one page client-side would lie.
 */
export function buildContactColumns({
  fieldColumns,
  sortDir,
  onCycleSort,
}: BuildContactColumnsParams): ContactColumn[] {
  return [
    {
      id: "select",
      header: () => <DataGridTableRowSelectAll />,
      cell: ({ row }) => <RowSelectCell row={row} />,
      enableResizing: false,
      enableHiding: false,
      size: 49,
    },
    {
      id: "contact",
      header: ({ column }) => <DataGridColumnHeader column={column} />,
      cell: ({ row }) => <ContactCell row={row.original} />,
      enableHiding: false,
      minSize: 220,
      size: 260,
      meta: { headerTitle: "Contact", autoSize: true },
    },
    {
      id: "reach",
      header: ({ column }) => (
        <DataGridColumnHeader column={column} visibility />
      ),
      cell: ({ row }) => <ReachCell row={row.original} />,
      size: 120,
      meta: { headerTitle: "Reachable on" },
    },
    {
      id: "stage",
      header: ({ column }) => (
        <div title="Lifecycle stage, derived from health, engagement and recent activity. New, Activated, Engaged, At risk or Dormant.">
          <DataGridColumnHeader column={column} visibility />
        </div>
      ),
      cell: ({ row }) => <StageBadge stage={row.original.stage} />,
      size: 112,
      meta: { headerTitle: "Stage" },
    },
    {
      id: "health",
      header: ({ column }) => (
        <div title="Health score, 0 to 100: under 34 is at risk, 67 and up is engaged.">
          <DataGridColumnHeader column={column} visibility />
        </div>
      ),
      cell: ({ row }) => <HealthCell row={row.original} />,
      minSize: 120,
      size: 124,
      meta: { headerTitle: "Health" },
    },
    {
      id: "value",
      header: () => <ValueHeader sortDir={sortDir} onCycleSort={onCycleSort} />,
      cell: ({ row }) => <ValueCell row={row.original} />,
      size: 120,
      meta: { headerTitle: "Portfolio", cellClassName: END_CELL },
    },
    {
      id: "tags",
      header: ({ column }) => (
        <DataGridColumnHeader column={column} visibility />
      ),
      cell: ({ row }) => <TagsCell row={row.original} />,
      minSize: 120,
      size: 176,
      meta: { headerTitle: "Tags" },
    },
    {
      id: "lastSeen",
      header: ({ column }) => <EndTitle column={column} />,
      cell: ({ row }) => <LastSeenCell row={row.original} />,
      size: 112,
      meta: { headerTitle: "Last seen", cellClassName: END_CELL },
    },
    ...fieldColumns.map((f): ContactColumn => ({
      id: fieldColumnId(f.id),
      header: ({ column }) =>
        f.type === "number" ? (
          <EndTitle column={column} />
        ) : (
          <div title={f.description ?? undefined}>
            <DataGridColumnHeader column={column} visibility />
          </div>
        ),
      cell: ({ row }) => (
        <ContactFieldValueText
          type={f.type}
          value={row.original.fields[f.key]}
        />
      ),
      minSize: 100,
      size: 144,
      meta: {
        headerTitle: f.label,
        cellClassName: cn("whitespace-nowrap", f.type === "number" && END_CELL),
      },
    })),
    {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => <ActionsCell row={row.original} />,
      enableResizing: false,
      enableHiding: false,
      size: 56,
    },
  ];
}
