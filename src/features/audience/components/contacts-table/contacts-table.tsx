"use client";

import type { DragEndEvent } from "@dnd-kit/core";
import {
  type OnChangeFn,
  type PaginationState,
  type RowSelectionState,
  useTable,
} from "@tanstack/react-table";
import { type ReactNode, useCallback, useMemo } from "react";

import {
  DataGrid,
  DataGridContainer,
  dataGridFeatures,
} from "@/components/reui/data-grid/data-grid";
import type { DataGridI18nOverrides } from "@/components/reui/data-grid/data-grid-i18n";
import { DataGridPagination } from "@/components/reui/data-grid/data-grid-pagination";
import { DataGridTableDnd } from "@/components/reui/data-grid/data-grid-table-dnd";
import {
  Frame,
  FrameDescription,
  FrameFooter,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { Button } from "@/components/ui/button";

import { buildContactColumns, CONTROL_COLUMN_PINNING } from "./contact-columns";
import { ContactsKpiBand } from "./contacts-kpi-band";
import { GridToolbar } from "./grid-toolbar";
import {
  type ContactRowActions,
  ContactRowActionsProvider,
} from "./row-actions";
import type { AudienceOverview } from "@/audience/audience.service";
import type { ContactFieldDefinition } from "@/audience/contracts";
import { useContactsGridLayout } from "@/audience/hooks/use-contacts-grid-layout";
import type { ContactRow } from "@/audience/utils/contact-row";

const whole = new Intl.NumberFormat("en-US");
const contactsLabel = (n: number) =>
  `${whole.format(n)} ${n === 1 ? "contact" : "contacts"}`;

/** Module scope: the grid keys its context on these labels' identity. */
const GRID_I18N = {
  labels: {
    paginationInfo: ({ from, to, count }) =>
      `${whole.format(from)} - ${whole.format(to)} of ${contactsLabel(count)}`,
    dragToReorder: "Drag to reorder the column",
  },
} satisfies DataGridI18nOverrides;

export const PAGE_SIZES = [10, 25, 50];

/** The server page the grid shows. `page` is 1-based, as the API pages are. */
export interface ContactsPage {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

export interface ContactsTableProps {
  rows: ContactRow[];
  overview: AudienceOverview | undefined;
  selectedIds: string[];
  onSelectionChange: (ids: string[]) => void;
  selectionActions?: ReactNode;
  sortDir: "asc" | "desc" | null;
  onCycleSort: () => void;
  copiedId: string | null;
  onOpen: (id: string) => void;
  onCopy: (row: ContactRow) => void;
  fieldColumns: ContactFieldDefinition[];
  paging: ContactsPage;
}

/**
 * The Contacts tab: workspace KPIs, then one server page of contacts on the
 * ReUI data grid, with drag-and-drop columns (order, hidden columns and
 * density are remembered in this browser).
 *
 * Selection, sort, paging and the copied-wallet flash are owned by the page;
 * the grid runs with manual sorting and pagination and never reorders or
 * slices the rows it is given. While rows are selected the page's bulk
 * actions take the toolbar's slot, at the same height, so rows never shift.
 */
export function ContactsTable({
  rows,
  overview,
  selectedIds,
  onSelectionChange,
  selectionActions,
  sortDir,
  onCycleSort,
  copiedId,
  onOpen,
  onCopy,
  fieldColumns,
  paging,
}: ContactsTableProps) {
  const columns = useMemo(
    () => buildContactColumns({ fieldColumns, sortDir, onCycleSort }),
    [fieldColumns, sortDir, onCycleSort]
  );
  const columnIds = useMemo(
    () => columns.map((c) => c.id as string),
    [columns]
  );
  const layout = useContactsGridLayout(columnIds);

  const rowActions = useMemo<ContactRowActions>(
    () => ({ open: onOpen, copyWallet: onCopy, copiedId }),
    [onOpen, onCopy, copiedId]
  );

  const rowSelection = useMemo<RowSelectionState>(
    () => Object.fromEntries(selectedIds.map((id) => [id, true as const])),
    [selectedIds]
  );
  const handleRowSelectionChange = useCallback<OnChangeFn<RowSelectionState>>(
    (updater) => {
      const next =
        typeof updater === "function" ? updater(rowSelection) : updater;
      onSelectionChange(Object.keys(next).filter((id) => next[id]));
    },
    [rowSelection, onSelectionChange]
  );

  const pagination = useMemo<PaginationState>(
    () => ({ pageIndex: paging.page - 1, pageSize: paging.pageSize }),
    [paging.page, paging.pageSize]
  );
  const handlePaginationChange = useCallback<OnChangeFn<PaginationState>>(
    (updater) => {
      const next =
        typeof updater === "function" ? updater(pagination) : updater;
      if (next.pageSize !== pagination.pageSize) {
        paging.onPageSizeChange(next.pageSize);
      } else if (next.pageIndex !== pagination.pageIndex) {
        paging.onPageChange(next.pageIndex + 1);
      }
    },
    [pagination, paging]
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
    autoResetPageIndex: false,
    pageCount: paging.totalPages,
    enableRowSelection: true,
    state: {
      rowSelection,
      pagination,
      columnOrder: layout.columnOrder,
      columnVisibility: layout.columnVisibility,
      columnPinning: CONTROL_COLUMN_PINNING,
    },
    onRowSelectionChange: handleRowSelectionChange,
    onPaginationChange: handlePaginationChange,
    onColumnOrderChange: layout.setColumnOrder,
    onColumnVisibilityChange: layout.setColumnVisibility,
  });

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id) {
      layout.moveColumn(String(active.id), String(over.id));
    }
  };

  const handleReset = () => {
    layout.reset();
    table.resetColumnSizing();
  };

  const sortNote =
    sortDir === "desc"
      ? "Highest value first"
      : sortDir === "asc"
        ? "Lowest value first"
        : null;

  return (
    <ContactRowActionsProvider value={rowActions}>
      <DataGrid
        table={table}
        recordCount={paging.totalItems}
        onRowClick={(row) => onOpen(row.id)}
        i18n={GRID_I18N}
        emptyMessage="No contacts on this page."
        tableLayout={{
          dense: layout.settings.density === "compact",
          cellBorder: layout.settings.columnLines,
          stripped: layout.settings.rowStripes,
          rowBorder: true,
          headerBorder: true,
          columnsResizable: true,
          columnsDraggable: true,
          // The header menu's Move left / Move right: the same reorder as a
          // drag, for anyone who would rather click.
          columnsMovable: true,
          // Off on purpose: pinning only locks the control columns in place.
          columnsPinnable: false,
          columnsVisibility: true,
        }}
        tableClassNames={{
          base: "text-sm",
          bodyRow: "group/row data-[state=selected]:bg-primary/[0.04]",
          edgeCell:
            "first:ps-(--frame-panel-header-px) last:pe-(--frame-panel-header-px)",
        }}
      >
        <Frame dense className="w-full">
          <FrameHeader className="flex-row items-center justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-px">
              <FrameTitle>Contacts</FrameTitle>
              <FrameDescription className="flex flex-wrap items-center gap-x-1.5 text-xs">
                <span className="tabular-nums">
                  {contactsLabel(paging.totalItems)}
                </span>
                {sortNote ? (
                  <>
                    <span
                      aria-hidden="true"
                      className="size-1 shrink-0 rounded-full bg-muted-foreground/40"
                    />
                    <span>{sortNote}</span>
                  </>
                ) : null}
              </FrameDescription>
            </div>
          </FrameHeader>

          <FramePanel className="p-0">
            <ContactsKpiBand overview={overview} />
            {selectedIds.length > 0 ? (
              <div
                role="region"
                aria-label="Selected contacts"
                className="flex min-h-13 flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-(--frame-panel-header-px) py-(--frame-panel-header-py)"
              >
                <p className="text-sm font-medium text-foreground tabular-nums">
                  {whole.format(selectedIds.length)} selected
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {selectionActions}
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="text-muted-foreground"
                    onClick={() => onSelectionChange([])}
                  >
                    Clear
                  </Button>
                </div>
              </div>
            ) : (
              <div className="border-b border-border">
                <GridToolbar
                  table={table}
                  settings={layout.settings}
                  onSettingsChange={layout.updateSettings}
                  onReset={handleReset}
                  isDefault={layout.isDefault}
                />
              </div>
            )}
            <DataGridContainer className="overflow-x-auto">
              <DataGridTableDnd handleDragEnd={handleDragEnd} />
            </DataGridContainer>
            <FrameFooter className="border-t border-border">
              <DataGridPagination sizes={PAGE_SIZES} />
            </FrameFooter>
          </FramePanel>
        </Frame>
      </DataGrid>
    </ContactRowActionsProvider>
  );
}
