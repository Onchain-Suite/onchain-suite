import {
  type FormStyleId,
  type FormSurface,
  surfaceForStyle,
} from "../forms.catalog";
import type { FormMeta } from "../forms.service";

/** Switch surface, keeping `style` consistent (hosted <-> inline fallback). */
export function applySurface(meta: FormMeta, surface: FormSurface): FormMeta {
  const style: FormStyleId =
    surface === "hosted"
      ? "hosted"
      : meta.style === "hosted"
        ? "inline"
        : meta.style;
  return { ...meta, surface, style };
}

/** Pick a widget style; the surface follows from it. */
export function applyStyle(meta: FormMeta, style: FormStyleId): FormMeta {
  return { ...meta, style, surface: surfaceForStyle(style) };
}
