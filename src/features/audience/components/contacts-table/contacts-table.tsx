"use client";

import {
  ChevronDownIcon,
  ChevronUpDownIcon,
  ChevronUpIcon,
  InformationCircleIcon,
} from "@heroicons/react/24/outline";
import {
  type ColumnDef,
  type RowSelectionState,
  useTable,
} from "@tanstack/react-table";
import { useMemo } from "react";

import { cn } from "@/lib/utils";

import type { ContactFieldDefinition } from "../../contracts/contact-fields";
import { formatUsd } from "../../utils";
import type { ContactRow } from "../../utils/contact-row";
import { ContactFieldValueText } from "../fields/contact-field-value";
import { StageBadge } from "../stage-badge";
import { ContactCell } from "./contact-cell";
import {
  DataGrid,
  DataGridContainer,
  type DataGridFeatures,
  dataGridFeatures,
} from "@/shared/components/reui/data-grid/data-grid";
import { DataGridTable } from "@/shared/components/reui/data-grid/data-grid-table";

type Column = ColumnDef<DataGridFeatures, ContactRow>;

/** The table's look before ReUI, kept: uppercase muted headers, roomy rows. */
const HEADER =
  "h-auto px-4 py-3 text-xs font-medium tracking-wide text-muted-foreground uppercase";
const CELL = "px-4 py-3.5";

const SORT_LABEL = {
  desc: "Sorted by lifetime value, highest first. Sort lowest first",
  asc: "Sorted by lifetime value, lowest first. Clear sort",
  none: "Sort by lifetime value",
} as const;

/**
 * The Contacts tab table: one page of contacts, on the ReUI data grid.
 * Selection, sort and the copied-wallet flash are owned by the page; this
 * only renders them, so the grid runs with manual sorting and pagination
 * and never reorders or slices the rows it is given.
 *
 * `fieldColumns` are the org's contact fields marked "show in table",
 * appended after the built-in columns. They are not sortable: the backend
 * cannot sort by them yet, and sorting one page client-side would lie.
 */
export function ContactsTable({
  rows,
  selectedIds,
  sortDir,
  copiedId,
  onCycleSort,
  onOpen,
  onToggle,
  onCopy,
  fieldColumns,
}: {
  rows: ContactRow[];
  selectedIds: string[];
  sortDir: "asc" | "desc" | null;
  copiedId: string | null;
  onCycleSort: () => void;
  onOpen: (id: string) => void;
  onToggle: (id: string) => void;
  onCopy: (row: ContactRow) => void;
  fieldColumns: ContactFieldDefinition[];
}) {
  const selected = useMemo(() => new Set(selectedIds), [selectedIds]);
  const rowSelection = useMemo<RowSelectionState>(
    () => Object.fromEntries(selectedIds.map((id) => [id, true as const])),
    [selectedIds]
  );

  const columns = useMemo<Column[]>(
    () => [
      {
        id: "contact",
        header: "Contact",
        cell: ({ row }) => (
          <ContactCell
            row={row.original}
            selected={selected.has(row.original.id)}
            copied={copiedId === row.original.id}
            onOpen={onOpen}
            onToggle={onToggle}
            onCopy={onCopy}
          />
        ),
        meta: {
          headerClassName: cn(HEADER, "ps-0 pe-4"),
          cellClassName: cn(CELL, "ps-0 pe-4"),
        },
      },
      {
        id: "stage",
        header: () => (
          <span
            className="inline-flex cursor-help items-center gap-1"
            title="Lifecycle stage, derived from health, engagement and recent activity. New, Activated, Engaged, At risk or Dormant."
          >
            Stage
            <InformationCircleIcon
              className="size-3.5 opacity-60"
              aria-hidden="true"
            />
          </span>
        ),
        cell: ({ row }) => <StageBadge stage={row.original.stage} />,
        meta: {
          headerTitle: "Stage",
          headerClassName: HEADER,
          cellClassName: CELL,
        },
      },
      {
        id: "value",
        header: () => (
          <button
            type="button"
            onClick={onCycleSort}
            aria-label={SORT_LABEL[sortDir ?? "none"]}
            title="On-chain lifetime value: the wallet's total portfolio value in USD at its last enrichment. A dash means it has not been enriched yet. Click to sort."
            className={cn(
              "ml-auto inline-flex items-center gap-1 normal-case transition-colors hover:text-foreground",
              sortDir && "text-foreground"
            )}
          >
            Value
            {sortDir === "desc" ? (
              <ChevronDownIcon className="size-3.5" aria-hidden="true" />
            ) : sortDir === "asc" ? (
              <ChevronUpIcon className="size-3.5" aria-hidden="true" />
            ) : (
              <ChevronUpDownIcon
                className="size-3.5 opacity-50"
                aria-hidden="true"
              />
            )}
          </button>
        ),
        cell: ({ row }) =>
          typeof row.original.lifetimeUsd === "number"
            ? formatUsd(row.original.lifetimeUsd)
            : "-",
        meta: {
          headerTitle: "Value",
          headerClassName: cn(HEADER, "text-right whitespace-nowrap"),
          cellClassName: cn(CELL, "text-right text-foreground tabular-nums"),
        },
      },
      {
        id: "lastSeen",
        header: "Last seen",
        cell: ({ row }) => row.original.lastActive ?? "-",
        meta: {
          headerClassName: cn(HEADER, "text-right whitespace-nowrap"),
          cellClassName: cn(
            CELL,
            "text-right whitespace-nowrap text-muted-foreground"
          ),
        },
      },
      ...fieldColumns.map((f): Column => ({
        id: `field:${f.id}`,
        header: () => <span title={f.description ?? undefined}>{f.label}</span>,
        cell: ({ row }) => (
          <ContactFieldValueText
            type={f.type}
            value={row.original.fields[f.key]}
          />
        ),
        meta: {
          headerTitle: f.label,
          headerClassName: cn(
            HEADER,
            "whitespace-nowrap",
            f.type === "number" && "text-right"
          ),
          cellClassName: cn(
            CELL,
            "whitespace-nowrap",
            f.type === "number" && "text-right"
          ),
        },
      })),
    ],
    [
      selected,
      copiedId,
      sortDir,
      fieldColumns,
      onCycleSort,
      onOpen,
      onToggle,
      onCopy,
    ]
  );

  const table = useTable({
    features: dataGridFeatures,
    columns,
    data: rows,
    getRowId: (row: ContactRow) => row.id,
    // The page owns paging and sorting (server-side); the grid renders.
    manualPagination: true,
    manualSorting: true,
    enableSorting: false,
    enableRowSelection: true,
    state: { rowSelection },
  });

  return (
    <DataGrid
      table={table}
      recordCount={rows.length}
      onRowClick={(row) => onOpen(row.id)}
      tableLayout={{ width: "auto", rowBorder: true, headerBorder: true }}
      tableClassNames={{
        base: "min-w-[560px] text-sm",
        bodyRow: "group/row data-[state=selected]:bg-primary/[0.04]",
      }}
    >
      <DataGridContainer className="overflow-x-auto">
        <DataGridTable />
      </DataGridContainer>
    </DataGrid>
  );
}
