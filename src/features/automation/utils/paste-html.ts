/** Scripts, frames and inline handlers that inboxes block anyway. */
const RISKY = /<\s*(script|iframe|object|embed|form)\b|\son[a-z]+\s*=/i;

/** True when the HTML has something an inbox would strip. */
export function isRiskyHtml(html: string): boolean {
  return RISKY.test(html);
}

/** The HTML's size in whole KB, never under 1 KB. */
export function htmlSizeLabel(html: string): string {
  const bytes = new TextEncoder().encode(html).length;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
