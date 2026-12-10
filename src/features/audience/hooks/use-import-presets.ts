"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { audiencePanelQueries } from "@/audience/audience-panels.queries";

/**
 * "Import from platform" presets (`GET /audience/imports/presets`). "" = none
 * or custom (manual mapping only); otherwise a platform id whose preset the
 * backend applies via `?platform=` on the import POST.
 */
export function useImportPresets() {
  const [importPlatform, setImportPlatform] = useState<string>("");

  // Presets discovery is effectively static - cache it for the session and
  // degrade silently to the manual-only flow if it fails (no toast, no gate).
  const presetsQuery = useQuery(audiencePanelQueries.importPresets());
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

  // Headers the selected preset maps (lowercased, trimmed): the backend's
  // `mappedColumns` plus any header map it exposes. The wizard leaves these
  // columns unmapped so the server-side preset applies to them.
  const presetHeaderSet = useMemo(() => {
    const set = new Set<string>();
    const headers = [
      ...(selectedPreset?.mappedColumns ?? []),
      ...Object.keys(selectedPreset?.mapping ?? {}),
    ];
    for (const header of headers) {
      const key = header.trim().toLowerCase();
      if (key) set.add(key);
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
