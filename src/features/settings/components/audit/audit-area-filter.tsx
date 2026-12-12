import { AuditAreaChip } from "./audit-area-chip";
import { areaLabel } from "@/settings/utils/audit-format";

interface AuditAreaFilterProps {
  areas: string[];
  /** The selected area id; null is "All". */
  area: string | null;
  onSelect: (area: string | null) => void;
}

export function AuditAreaFilter({
  areas,
  area,
  onSelect,
}: AuditAreaFilterProps) {
  if (areas.length === 0) return null;
  return (
    <div className="mb-4 flex flex-wrap gap-2">
      <AuditAreaChip active={area === null} onClick={() => onSelect(null)}>
        All
      </AuditAreaChip>
      {areas.map((a) => (
        <AuditAreaChip key={a} active={area === a} onClick={() => onSelect(a)}>
          {areaLabel(a)}
        </AuditAreaChip>
      ))}
    </div>
  );
}
