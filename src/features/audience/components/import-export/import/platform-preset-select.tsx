import { memo } from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type { AudienceImportPreset } from "@/audience/audience.service";
import { PLATFORM_NONE } from "@/audience/constants/import-export";

interface PlatformPresetSelectProps {
  presets: AudienceImportPreset[];
  value: string;
  onChange: (platform: string) => void;
}

/**
 * "Import from platform" preset picker (`GET /audience/imports/presets`).
 * Defaults to none/custom; when a platform is chosen the import POST carries
 * `?platform=` so the backend auto-maps that platform's CSV export headers
 * (explicit column mappings still override). Renders nothing when no presets
 * are available (fetch failure degrades to the manual-only flow).
 */
export const PlatformPresetSelect = memo(function PlatformPresetSelect({
  presets,
  value,
  onChange,
}: PlatformPresetSelectProps) {
  if (presets.length === 0) return null;
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs font-medium text-muted-foreground">
        Import from platform
      </span>
      <Select
        value={value === "" ? PLATFORM_NONE : value}
        onValueChange={(v) => onChange(v === PLATFORM_NONE ? "" : v)}
      >
        <SelectTrigger
          aria-label="Import from platform"
          className="h-9 w-52 rounded-lg border-border bg-background text-sm"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="rounded-xl">
          <SelectItem value={PLATFORM_NONE}>Custom (manual mapping)</SelectItem>
          {presets.map((preset) => (
            <SelectItem key={preset.platform} value={preset.platform}>
              {preset.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
});
