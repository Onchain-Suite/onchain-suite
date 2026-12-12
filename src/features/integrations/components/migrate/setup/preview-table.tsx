import type { MigratePreviewRow } from "@/integrations/contracts";
import { keyedPreviewRows } from "@/integrations/utils/migrate-display";

/** The preview shows this many rows at most, whatever the server sends. */
export const PREVIEW_ROWS = 20;

const numberFmt = new Intl.NumberFormat("en-US");

export interface PreviewTableProps {
  rows: readonly MigratePreviewRow[];
  total: number | null;
}

/**
 * The first rows as they would arrive: who (wallet first, then email, then
 * name) and which collections they come from. Values are shown exactly as
 * the API returned them.
 */
export function PreviewTable({ rows, total }: PreviewTableProps) {
  if (rows.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Nobody matches these settings yet.
      </p>
    );
  }
  const shown = rows.slice(0, PREVIEW_ROWS);
  const keyed = keyedPreviewRows(shown);
  return (
    <div className="space-y-1.5">
      <p className="text-xs text-muted-foreground">
        {total !== null
          ? `${numberFmt.format(total)} contacts. The first ${shown.length}:`
          : `The first ${shown.length} contacts:`}
      </p>
      <div className="max-h-64 overflow-auto rounded-lg border border-border">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 bg-muted text-muted-foreground">
            <tr>
              <th className="px-2.5 py-1.5 font-medium">Contact</th>
              <th className="px-2.5 py-1.5 font-medium">Name</th>
              <th className="px-2.5 py-1.5 font-medium">From</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {keyed.map(({ key, row: r }) => (
              <tr key={key}>
                <td className="max-w-48 truncate px-2.5 py-1.5 font-mono text-foreground">
                  {r.wallet ?? r.email ?? "-"}
                </td>
                <td className="max-w-32 truncate px-2.5 py-1.5 text-foreground">
                  {r.name ?? ""}
                </td>
                <td className="max-w-40 truncate px-2.5 py-1.5 text-muted-foreground">
                  {r.collections.join(", ")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
