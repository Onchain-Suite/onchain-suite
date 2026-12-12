/* Is a pasted string a Figma file link we can read frames from? Pure. */

const HOSTS = new Set(["figma.com", "www.figma.com"]);
/** `/file/<key>`, `/design/<key>`, `/proto/<key>`, `/board/<key>` and the
 *  branch form `/design/<key>/branch/<branchKey>`. */
const PATH = /^\/(file|design|proto)\/([A-Za-z0-9]{10,})(\/|$)/;

export type FigmaLinkCheck =
  { ok: true; fileKey: string; url: string } | { ok: false; reason: string };

/**
 * Checks a pasted link before any request: an https figma.com file, design or
 * prototype link. FigJam boards have no frames to render, so they are named
 * as such rather than failing later.
 */
export function checkFigmaLink(input: string): FigmaLinkCheck {
  const raw = input.trim();
  if (!raw) return { ok: false, reason: "Paste a link to a Figma file." };
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return {
      ok: false,
      reason: "That isn't a link. Copy it from Figma's Share button.",
    };
  }
  if (parsed.protocol !== "https:" || !HOSTS.has(parsed.hostname)) {
    return {
      ok: false,
      reason:
        "That isn't a Figma link. It should start with https://www.figma.com/.",
    };
  }
  if (parsed.pathname.startsWith("/board/")) {
    return {
      ok: false,
      reason: "That's a FigJam board. Paste a link to a design file.",
    };
  }
  const match = PATH.exec(parsed.pathname);
  if (!match) {
    return {
      ok: false,
      reason:
        "That Figma link doesn't point to a file. Open the file and copy its link.",
    };
  }
  return { ok: true, fileKey: match[2], url: parsed.toString() };
}
