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

/**
 * Normalize `GET /audience/imports/presets` into {@link AudienceImportPreset}
 * rows. Accepts an array of preset objects, an array of platform ids, a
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
      const platform =
        typeof entry.platform === "string" && entry.platform.trim().length > 0
          ? entry.platform.trim()
          : typeof entry.id === "string" && entry.id.trim().length > 0
            ? entry.id.trim()
            : null;
      if (!platform) return null;
      return {
        platform,
        label:
          typeof entry.label === "string" && entry.label.trim().length > 0
            ? entry.label.trim()
            : typeof entry.name === "string" && entry.name.trim().length > 0
              ? entry.name.trim()
              : prettifyPlatformId(platform),
        mapping: toStringMap(entry.mapping ?? entry.headers),
      };
    })
    .filter((row): row is AudienceImportPreset => row !== null);
};
