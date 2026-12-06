import { resolveBrandAssetUrl } from "@/lib/brand-assets";
import { isJsonObject } from "@/lib/utils";

/** The branding payload is sometimes wrapped in `{ data }`. */
function brandingRoot(payload: unknown): Record<string, unknown> | undefined {
  return isJsonObject(payload)
    ? isJsonObject(payload.data)
      ? payload.data
      : payload
    : undefined;
}

export function resolvePrimaryLogo(payload: unknown): string | null {
  const root = brandingRoot(payload);
  if (!root) return null;
  const preview = isJsonObject(root.logoPreview) ? root.logoPreview : undefined;
  const logos = isJsonObject(root.logos) ? root.logos : undefined;
  const candidate =
    preview?.primaryUrl ??
    root.primaryLogoUrl ??
    logos?.primary ??
    root.logoUrl;
  return (
    resolveBrandAssetUrl(typeof candidate === "string" ? candidate : "") ?? null
  );
}

/** Read the saved brand/accent colour, normalised to a `#rrggbb` string. */
export function resolveAccent(payload: unknown): string | null {
  const root = brandingRoot(payload);
  if (!root) return null;
  const colors = isJsonObject(root.colors) ? root.colors : undefined;
  const raw =
    (typeof root.brandColor === "string" && root.brandColor) ||
    (typeof root.accentColor === "string" && root.accentColor) ||
    (typeof colors?.primary === "string" && colors.primary) ||
    "";
  const trimmed = raw.trim();
  if (!/^#?[0-9a-fA-F]{6}$/.test(trimmed)) return null;
  return trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
}
