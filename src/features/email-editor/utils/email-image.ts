/* The <img> an image block renders as in the sent email. Pure. */

/** The email's content column; an image never renders wider. */
export const EMAIL_IMAGE_MAX = 552;

/**
 * How wide to render an image: its stored width (an import from Canva or
 * Figma records one) capped at the column, so a small frame is never
 * upscaled. An image without a usable width fills the column, as before.
 */
export function emailImageWidth(stored: unknown): number {
  const w = typeof stored === "number" ? stored : Number(stored);
  return Number.isFinite(w) && w >= 1
    ? Math.min(Math.round(w), EMAIL_IMAGE_MAX)
    : EMAIL_IMAGE_MAX;
}

/** `src` and `alt` arrive already escaped for an attribute. */
export function emailImageTag(src: string, alt: string, stored: unknown) {
  const w = emailImageWidth(stored);
  return `<img src="${src}" alt="${alt}" width="${w}" style="display:block;width:100%;max-width:${w}px;border:0;border-radius:6px">`;
}

/** The image inside its link, if it has one; `href` arrives escaped. The
 *  link goes inside the cell: Outlook ignores links wrapped around tables. */
export function emailImageLink(href: string, img: string): string {
  return href
    ? `<a href="${href}" style="text-decoration:none">${img}</a>`
    : img;
}
