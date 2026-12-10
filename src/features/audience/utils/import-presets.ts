import { isJsonObject } from "@/lib/utils";

import { extractData } from "../audience-request";
import type { AudienceImportPreset } from "../contracts";

const prettifyPlatformId = (platform: string) =>
  platform
    .split(/[_-]+/)
    .filter((part) => part.length > 0)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(" ");

const toStringMap = (value: unknown): Record<string, string> | undefined => {
  if (!isJsonObject(value)) return undefined;
  const entries = Object.entries(value).filter(
    (entry): entry is [string, string] => typeof entry[1] === "string"
  );
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
};

const nonEmpty = (value: unknown): string | null =>
  typeof value === "string" && value.trim().length > 0 ? value.trim() : null;

const toStringList = (value: unknown): string[] | undefined => {
  if (!Array.isArray(value)) return undefined;
  const list = value
    .map(nonEmpty)
    .filter((item): item is string => item !== null);
  return list.length > 0 ? list : undefined;
};

/**
 * Normalize `GET /audience/imports/presets` into {@link AudienceImportPreset}
 * rows. The backend sends `{ presets: [{ key, label, mappedColumns }] }`;
 * also accepts an array of preset objects, an array of platform ids, a
 * `{ presets | platforms: [...] }` wrapper, or a platform-keyed object.
 */
export const normalizeImportPresets = (
  payload: unknown
): AudienceImportPreset[] => {
  const root = extractData<unknown>(payload);
  const rootObj = isJsonObject(root) ? root : undefined;
  const list = Array.isArray(root)
    ? root
    : Array.isArray(rootObj?.presets)
      ? rootObj.presets
      : Array.isArray(rootObj?.platforms)
        ? rootObj.platforms
        : rootObj
          ? Object.entries(rootObj).map(([platform, value]) => ({
              platform,
              ...(isJsonObject(value) ? value : {}),
            }))
          : [];

  return list
    .map((entry): AudienceImportPreset | null => {
      if (typeof entry === "string" && entry.trim().length > 0) {
        const platform = entry.trim();
        return { platform, label: prettifyPlatformId(platform) };
      }
      if (!isJsonObject(entry)) return null;
      // The backend sends the id as `key`; `platform`/`id` are older shapes.
      const platform =
        nonEmpty(entry.key) ?? nonEmpty(entry.platform) ?? nonEmpty(entry.id);
      if (!platform) return null;
      const mappedColumns = toStringList(entry.mappedColumns);
      return {
        platform,
        label:
          nonEmpty(entry.label) ??
          nonEmpty(entry.name) ??
          prettifyPlatformId(platform),
        mapping: toStringMap(entry.mapping ?? entry.headers),
        ...(mappedColumns ? { mappedColumns } : {}),
      };
    })
    .filter((row): row is AudienceImportPreset => row !== null);
};
