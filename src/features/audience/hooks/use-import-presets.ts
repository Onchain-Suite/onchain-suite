"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { audienceService } from "@/audience/audience.service";

const PRESETS_CACHE_MS = 24 * 60 * 60 * 1000;

/**
 * "Import from platform" presets (`GET /audience/imports/presets`). "" = none
 * or custom (manual mapping only); otherwise a platform id whose preset the
 * backend applies via `?platform=` on the import POST.
 */
export function useImportPresets() {
  const [importPlatform, setImportPlatform] = useState<string>("");

  // Presets discovery is effectively static - cache it for the session and
  // degrade silently to the manual-only flow if it fails (no toast, no gate).
  const presetsQuery = useQuery({
    queryKey: ["audience", "imports", "presets"],
    queryFn: () => audienceService.listImportPresets(),
    staleTime: PRESETS_CACHE_MS,
    gcTime: PRESETS_CACHE_MS,
  });
  const importPresets = useMemo(
    () => presetsQuery.data ?? [],
    [presetsQuery.data]
  );

  const selectedPreset = useMemo(
    () =>
      importPresets.find((preset) => preset.platform === importPlatform) ??
      null,
    [importPresets, importPlatform]
  );

  // Headers the selected preset pre-maps (case-insensitive), when the
  // discovery payload exposes the header map - used purely as a visual hint.
  const presetHeaderSet = useMemo(() => {
    const set = new Set<string>();
    for (const header of Object.keys(selectedPreset?.mapping ?? {})) {
      set.add(header.trim().toLowerCase());
    }
    return set;
  }, [selectedPreset]);

  return {
    importPlatform,
    setImportPlatform,
    importPresets,
    selectedPreset,
    presetHeaderSet,
  };
}

export type ImportPresets = ReturnType<typeof useImportPresets>;
