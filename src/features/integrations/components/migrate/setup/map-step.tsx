"use client";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";

import { FieldMapRow } from "./field-map-row";
import type {
  MigrateFieldMapping,
  MigrateSourceField,
} from "@/integrations/contracts";
import { LIST_PAGE } from "@/integrations/utils/migrate-display";

export interface MapStepProps {
  label: string;
  fields: readonly MigrateSourceField[];
  fieldMap: readonly MigrateFieldMapping[];
  /** False when this source's runs ignore the map (Braze, Customer.io,
   *  Iterable): a note instead of rows. */
  applies: boolean;
  /** Stable: rows are memoized against it. */
  onMappingChange: (next: MigrateFieldMapping) => void;
}

/**
 * Step 2: where each source field lands, pre-filled from the source's own
 * suggestions. A long field list shows a page at a time.
 */
export function MapStep({
  label,
  fields,
  fieldMap,
  applies,
  onMappingChange,
}: MapStepProps) {
  const [limit, setLimit] = useState(LIST_PAGE);
  const bySource = useMemo(
    () => new Map(fieldMap.map((m) => [m.source, m])),
    [fieldMap]
  );
  const mapped = fieldMap.filter((m) => m.target !== null).length;

  if (!applies) {
    return (
      <p className="text-sm text-muted-foreground">
        Field mapping doesn&apos;t apply to {label} yet: its export brings its
        own attributes across as they are.
      </p>
    );
  }

  if (fields.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {label} didn&apos;t list any fields. Email, wallet and name come across
        as they are.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">
        {mapped} of {fields.length} fields mapped. Unmapped fields are skipped.
      </p>
      <div className="max-h-80 divide-y divide-border overflow-y-auto rounded-lg border border-border px-3">
        {fields.slice(0, limit).map((f) => (
          <FieldMapRow
            key={f.key}
            field={f}
            mapping={
              bySource.get(f.key) ?? {
                source: f.key,
                target: null,
                createField: false,
              }
            }
            onChange={onMappingChange}
          />
        ))}
      </div>
      {fields.length > limit ? (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setLimit((n) => n + LIST_PAGE)}
        >
          Show more ({fields.length - limit} left)
        </Button>
      ) : null}
    </div>
  );
}
