import { Search01Icon } from "@hugeicons/core-free-icons";
import { memo, type ReactNode, useMemo, useState } from "react";

import { Icon } from "@/components/common";

import { SelectListRow } from "@/campaigns/components/campaign-form/audience/select-list-row";
import {
  filterRows,
  type SelectListRow as SelectListRowData,
} from "@/campaigns/utils/audience-step-rows";

interface SelectListProps {
  rows: readonly SelectListRowData[];
  loading?: boolean;
  emptyText: ReactNode;
  searchPlaceholder: string;
  selectedAudiences: readonly string[];
  onToggle: (id: string) => void;
  /** When provided, search is controlled by the parent (server-side) and rows
   *  are shown as-is; otherwise search filters the loaded rows client-side. */
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  footerNote?: ReactNode;
}

export const SelectList = memo(function SelectList({
  rows,
  loading = false,
  emptyText,
  searchPlaceholder,
  selectedAudiences,
  onToggle,
  searchValue,
  onSearchChange,
  footerNote,
}: SelectListProps) {
  const [internalQuery, setInternalQuery] = useState("");
  const controlled = onSearchChange !== undefined;
  const query = controlled ? (searchValue ?? "") : internalQuery;
  const setQuery = controlled ? onSearchChange : setInternalQuery;
  const filtered = useMemo(
    // Controlled: the server already filtered.
    () => (controlled ? rows : filterRows(rows, query)),
    [controlled, rows, query]
  );

  return (
    <div>
      <div className="relative border-b border-border">
        <Icon
          icon={Search01Icon}
          className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
          className="h-11 w-full bg-transparent pl-11 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
        />
      </div>
      {loading ? (
        <div className="p-6 text-sm text-muted-foreground">Loading…</div>
      ) : rows.length === 0 ? (
        <div className="p-6 text-sm text-muted-foreground">{emptyText}</div>
      ) : filtered.length === 0 ? (
        <div className="p-6 text-sm text-muted-foreground">
          Nothing matches “{query}”.
        </div>
      ) : (
        <ul className="max-h-72 divide-y divide-border overflow-y-auto">
          {filtered.map((row) => (
            <SelectListRow
              key={row.id}
              row={row}
              selected={selectedAudiences.includes(row.id)}
              onToggle={onToggle}
            />
          ))}
        </ul>
      )}
      {footerNote && !loading && rows.length > 0 ? (
        <div className="border-t border-border px-4 py-2 text-[11px] text-muted-foreground">
          {footerNote}
        </div>
      ) : null}
    </div>
  );
});
