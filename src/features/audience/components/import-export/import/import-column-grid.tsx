import { memo } from "react";

import { ImportColumnCard } from "@/audience/components/import-export/import/import-column-card";
import type { CSVColumn } from "@/audience/types/import-export";

interface ImportColumnGridProps {
  columns: CSVColumn[];
  importPlatform: string;
  presetHeaderSet: Set<string>;
  onMap: (index: number, value: string) => void;
}

/** CSV column mapping cards, three across on wide screens. */
export const ImportColumnGrid = memo(function ImportColumnGrid({
  columns,
  importPlatform,
  presetHeaderSet,
  onMap,
}: ImportColumnGridProps) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
      {columns.map((column, index) => (
        <ImportColumnCard
          key={column.header}
          column={column}
          index={index}
          // Unmapped columns the platform preset covers are applied
          // server-side; manual selection below overrides.
          isPresetMapped={
            !column.mappedTo &&
            Boolean(importPlatform) &&
            presetHeaderSet.has(column.header.trim().toLowerCase())
          }
          onMap={onMap}
        />
      ))}
    </div>
  );
});
