/* Layout helpers (draft T3): the content slot and the preview. Pure. */

const SLOT = /\{\{\{\s*content\s*\}\}\}/g;

/** What a new layout starts with: a centred column and the slot. */
export const STARTER_LAYOUT_HTML = `<div style="max-width:560px;margin:0 auto;padding:32px;font-family:Helvetica,Arial,sans-serif">
  {{{ content }}}
</div>`;

/** How many `{{{ content }}}` slots the HTML has. A layout needs exactly one. */
export const slotCount = (html: string): number =>
  (html.match(SLOT) ?? []).length;

/** Why the layout cannot be saved yet, or null when it can. */
export function layoutProblem(name: string, html: string): string | null {
  if (!name.trim()) return "Name the layout first.";
  const slots = slotCount(html);
  if (slots === 0) return "Add {{{ content }}} where templates go.";
  if (slots > 1) return "Use {{{ content }}} once.";
  return null;
}

/** The layout with sample content in the slot, for a sandboxed preview. */
export const previewLayout = (html: string): string =>
  html.replace(SLOT, "<p>Your template's content goes here.</p>");
