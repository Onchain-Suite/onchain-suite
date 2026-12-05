/**
 * Generates the landing page's dark theme from ns.css.
 *
 *   bun run gen:ns-dark   (node scripts/gen-ns-dark-css.mjs)
 *
 * ns.css hard-codes ~250 light colours outside its tokens (white cards, grey
 * borders, the product mock-ups). Rather than hand-copy every rule, this reads
 * ns.css and, for each rule that uses a light literal, emits the same rule
 * (same nesting, same @media) with the colour mapped to dark:
 *
 *   - light surfaces (backgrounds, borders, outlines, light SVG fills) get
 *     darker, toward the brand's Midnight navy;
 *   - dark text (color, dark neutral SVG fills/strokes) gets lighter;
 *   - mid/saturated brand colours (Electric Blue, greens, oranges) and white
 *     text on blue buttons are left alone;
 *   - rules inside the page's existing dark sections (.dark) are skipped:
 *     they are already designed for dark.
 *
 * Everything is scoped under [data-ns-theme="dark"], which ns-shell.tsx sets,
 * so light mode is byte-for-byte unchanged. Token values (--bg, --ink, the
 * mock-up --u-* palette, ...) are set by hand below, derived from the brand's
 * own dark tokens (--dark, --dark-2, --dark-line, --dark-ink, --dark-grey).
 *
 * Re-run after changing ns.css, or the dark theme drifts.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import postcss from "postcss";

const SITE = "src/features/website/components/site";
const SRC = path.join(SITE, "ns.css");
const OUT = path.join(SITE, "ns-dark.css");
// The site's markup also carries ~400 inline colours (style={{ color: ... }}
// and SVG fill/stroke attributes); those are read from the bundle.
const BUNDLE = path.join(SITE, "site-bundle.jsx");
// :where() adds no specificity, so each override has exactly the weight of the
// rule it mirrors: it beats that rule (this file loads after ns.css) but never
// a MORE specific light rule it does not mirror (e.g. .btn.solid over .btn).
const SCOPE = ':where([data-ns-theme="dark"]) .ns';
// The same rules apply when the visitor has made no choice ("system") and the
// OS is dark: emitted a second time under the media query, so dark mode works
// with JS off (web.dev "dark-mode": default to the system preference).
const SYSTEM_SCOPE = ':where([data-ns-theme="system"]) .ns';
// Sections that are dark in both themes (.dark / .is-dark) are already
// designed for a dark page: inline-style and SVG rules must not touch what is
// inside them (the stylesheet pass skips them the same way).
// Scoped to .ns: <html> itself carries .dark from the app's theme provider.
const OUTSIDE_DARK = ":not(.ns :is(.dark, .is-dark) *)";

// ---- colour maths -----------------------------------------------------------

const clamp01 = (n) => Math.min(1, Math.max(0, n));

function parseColor(raw) {
  const hex = /^#([0-9a-f]{3,8})$/i.exec(raw);
  if (hex) {
    let h = hex[1];
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join("");
    if (h.length !== 6 && h.length !== 8) return null;
    const n = (i) => parseInt(h.slice(i, i + 2), 16);
    return { r: n(0), g: n(2), b: n(4), a: h.length === 8 ? n(6) / 255 : 1 };
  }
  const fn =
    /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(
      raw
    );
  if (fn)
    return {
      r: +fn[1],
      g: +fn[2],
      b: +fn[3],
      a: fn[4] === undefined ? 1 : +fn[4],
    };
  return null;
}

function toHsl({ r, g, b }) {
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h =
    max === R
      ? (G - B) / d + (G < B ? 6 : 0)
      : max === G
        ? (B - R) / d + 2
        : (R - G) / d + 4;
  return { h: h * 60, s, l };
}

function toCss({ h, s, l }, a) {
  const hsl = `${Math.round(h)} ${Math.round(clamp01(s) * 100)}% ${Math.round(clamp01(l) * 100)}%`;
  return a < 1 ? `hsl(${hsl} / ${+a.toFixed(3)})` : `hsl(${hsl})`;
}

// WCAG contrast against the dark page (--dark, #010F31).
const channel = (v) => {
  const x = v / 255;
  return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
};
const luminance = ({ r, g, b }) =>
  0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
const PAGE_LUM = luminance({ r: 1, g: 15, b: 49 });
const contrastOnPage = (c) =>
  (Math.max(luminance(c), PAGE_LUM) + 0.05) /
  (Math.min(luminance(c), PAGE_LUM) + 0.05);
// 4.5:1 is the WCAG AA minimum; 5 leaves room for text on tinted pills, which
// sit a little lighter than the page.
const TEXT_MIN_CONTRAST = 5;

// The brand Midnight hue; neutrals are tinted toward it so greys read navy.
const NAVY_HUE = 218;

/** A light surface colour -> its dark counterpart (white -> a card just above the page). */
function darkSurface(c) {
  const { h, s, l } = toHsl(c);
  const neutral = s < 0.2;
  return toCss(
    {
      h: neutral ? NAVY_HUE : h,
      s: neutral ? 0.55 : Math.min(s, 0.42),
      l: Math.min(0.4, 0.14 + (1 - l) * 0.7),
    },
    c.a
  );
}

/** A dark text colour -> a light one, keeping hue for coloured text. */
function lightInk(c) {
  const { h, s, l } = toHsl(c);
  const neutral = s < 0.25;
  return toCss(
    {
      h: neutral ? NAVY_HUE : h,
      s: neutral ? 0.35 : Math.min(s, 0.8),
      // Coloured text needs >= 4.5:1 on the navy page; 0.74 clears it for
      // every brand hue (blue is the hardest).
      l: neutral ? 0.96 - l * 0.7 : Math.max(0.74, 0.96 - l * 0.7),
    },
    c.a
  );
}

const INK_PROPS =
  /^(color|caret-color|text-decoration-color|-webkit-text-fill-color)$/;
const SURFACE_PROPS =
  /^(background(-color|-image)?|border(-(top|right|bottom|left|block|inline)(-(start|end))?)?(-color)?|outline(-color)?|box-shadow|column-rule(-color)?)$/;
const SVG_PROPS = /^(fill|stroke)$/;

const COLOR_TOKEN = /#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|\bwhite\b/gi;

/** Maps the colours in one declaration value; returns null when nothing changed. */
// Brand colours set through tokens are fine as fills/backgrounds but too dark
// as TEXT on navy (Electric Blue is 1.9:1). In text mode they become lighter
// tints of the same hue.
const TOKEN_TEXT = {
  "--accent": "color-mix(in oklab, #1727E0 42%, white)",
  "--btn": "color-mix(in oklab, #1727E0 42%, white)",
  "--u-blue": "color-mix(in oklab, #1727E0 42%, white)",
  "--u-o": "color-mix(in oklab, #C2410C 62%, white)",
  "--orange": "color-mix(in oklab, #FF6828 70%, white)",
};
const TOKEN_REF = /var\(\s*(--[\w-]+)\s*\)/g;

/**
 * Maps the colours in one declaration value; returns null when nothing changed.
 * `text` is true when the value paints text (CSS color, SVG text fill, the
 * background of background-clip:text): then dark colours lighten and light
 * ones stay, whatever the property.
 */
function mapValue(prop, value, text = INK_PROPS.test(prop)) {
  let changed = false;
  const mapped = value.replace(COLOR_TOKEN, (token) => {
    const c = parseColor(token.toLowerCase() === "white" ? "#ffffff" : token);
    if (!c) return token;
    const { s, l } = toHsl(c);
    // Faint translucent white/grey overlays (badges on blue pills, glass
    // sheens) sit on coloured elements, not on the page: leave them.
    if (c.a < 0.5 && s < 0.2 && l >= 0.6) return token;
    let out = null;
    if (text) {
      // Lighten text that is too dim on navy; anything already legible (white,
      // light tints) stays.
      if (c.a >= 0.5 && contrastOnPage(c) < TEXT_MIN_CONTRAST)
        out = lightInk(c);
    } else if (SURFACE_PROPS.test(prop)) {
      // Shadows stay as they are: dark shadows on a dark page simply recede.
      if (prop === "box-shadow" && l < 0.6) return token;
      if (l >= 0.6) out = darkSurface(c);
    } else if (SVG_PROPS.test(prop)) {
      if (l >= 0.6) out = darkSurface(c);
      // Very dark fills are ink (icons, the footer wordmark), even when the
      // colour is the saturated brand navy: lighten them.
      else if (l < 0.3) out = lightInk(c);
    }
    if (!out) return token;
    changed = true;
    return out;
  });
  // Token substitution runs AFTER the colour pass, so the hex inside the
  // inserted color-mix() is not lightened a second time.
  const next = text
    ? mapped.replace(TOKEN_REF, (ref, name) => {
        if (!TOKEN_TEXT[name]) return ref;
        changed = true;
        return TOKEN_TEXT[name];
      })
    : mapped;
  return changed ? next : null;
}

// ---- generate -----------------------------------------------------------------

const DARK_SECTION = /\.dark(?![\w-])|\.is-dark(?![\w-])/;

const insideDarkSection = (node) => {
  for (let p = node.parent; p && p.type !== "root"; p = p.parent) {
    if (p.type === "rule" && DARK_SECTION.test(p.selector)) return true;
  }
  return false;
};

const root = postcss.parse(readFileSync(SRC, "utf8"), { from: SRC });
const ns = root.nodes.find(
  (n) => n.type === "rule" && n.selector.trim() === ".ns"
);
if (!ns) throw new Error("No top-level .ns rule in ns.css");

const dark = ns.clone({ selector: SCOPE });
let mapped = 0;

/**
 * Maps every colour declaration under `container` to its dark equivalent and
 * drops everything else. With `tokens`, custom properties are mapped too (as
 * text when the name says ink/text/fg, as a surface otherwise).
 */
function mapTree(container, { tokens = false } = {}) {
  container.walkDecls((decl) => {
    const custom = decl.prop.startsWith("--");
    if ((custom && !tokens) || insideDarkSection(decl)) return decl.remove();
    const rule = decl.parent;
    const selector = rule?.type === "rule" ? rule.selector : "";
    const clipText =
      rule?.nodes?.some(
        (n) =>
          n.type === "decl" &&
          /background-clip$/.test(n.prop) &&
          /\btext\b/.test(n.value)
      ) ?? false;
    const text = custom
      ? /(ink|text|fg)$/.test(decl.prop)
      : INK_PROPS.test(decl.prop) ||
        (decl.prop === "fill" &&
          /(^|[\s>+~,(])(text|tspan)\b/.test(selector)) ||
        (clipText && /^background/.test(decl.prop));
    // A custom property maps like a background (surface) unless it is ink.
    const next = mapValue(custom ? "background" : decl.prop, decl.value, text);
    if (next === null) return decl.remove();
    decl.value = next;
    mapped += 1;
  });
  container.walkComments((c) => c.remove());
  // Drop rules and at-rules left empty, innermost first.
  let pruned = true;
  while (pruned) {
    pruned = false;
    container.walk((node) => {
      if (
        (node.type === "rule" || node.type === "atrule") &&
        node.nodes &&
        node.nodes.length === 0
      ) {
        node.remove();
        pruned = true;
      }
    });
  }
}
mapTree(dark);

// ---- feature stylesheets written as `.ns .x { }` ---------------------------------
// The retention playbook ships its own CSS on the same tokens, with some
// hardcoded white surfaces. Same mapping; `.ns` at the start of each top-level
// selector becomes SCOPE. print.css is paper-only and stays light.
const PLAYBOOK = "src/features/website/components/retention-playbook/styles";
const extraSheets = readdirSync(PLAYBOOK)
  .filter((f) => f.endsWith(".css") && f !== "print.css")
  .sort()
  .map((f) => {
    const file = path.join(PLAYBOOK, f);
    const sheet = postcss.parse(readFileSync(file, "utf8"), { from: file });
    mapTree(sheet, { tokens: true });
    sheet.walkRules((rule) => {
      if (rule.parent?.type === "rule") return; // nested: relative already
      rule.selectors = rule.selectors.map((sel) =>
        sel.startsWith(".ns")
          ? sel.replace(/^\.ns(?![\w-])/, SCOPE)
          : `${SCOPE} ${sel}`
      );
    });
    return sheet.nodes.length ? `/* ${f} */\n${sheet.toString().trim()}` : "";
  })
  .filter(Boolean)
  .join("\n\n");

// ---- inline colours in the markup ---------------------------------------------
// React renders style={{ color: "#010F31", fontSize: "16px" }} as
// style="color:#010F31;font-size:16px", so a declaration is matched exactly by
// [style^="prop:value"] or [style*=";prop:value"]. Inline styles beat any
// selector, hence !important (scoped to dark mode only).
const bundle = readFileSync(BUNDLE, "utf8");
const kebab = (camel) => camel.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const cssStr = (v) => `"${v.replace(/["\\]/g, "\\$&")}"`;

// Colours are often passed through constants (var N = "#010F31"; then
// style={{ color: N }} or fill={N}); React writes the resolved value.
const CONSTS = new Map(
  [
    ...bundle.matchAll(
      /\bvar\s+([A-Za-z_$][\w$]*)\s*=\s*"(#[0-9A-Fa-f]{3,8})"/g
    ),
  ].map((m) => [m[1], m[2]])
);

const inlineRules = new Map();
const addInlineRule = (prop, value) => {
  const next = mapValue(prop, value);
  if (next === null) return;
  const decl = `${prop}:${value}`;
  inlineRules.set(
    decl,
    `${SCOPE} :is([style^=${cssStr(decl)}], [style*=${cssStr(`;${decl}`)}])${OUTSIDE_DARK}{ ${prop}:${next} !important; }`
  );
};
for (const m of bundle.matchAll(
  /\b([a-zA-Z]+):\s*([A-Za-z_$][\w$]*)\s*[,}\n]/g
)) {
  const value = CONSTS.get(m[2]);
  if (value) addInlineRule(kebab(m[1]), value);
}
for (const m of bundle.matchAll(
  /\b([a-zA-Z]+):\s*"([^"\n]*?(?:#[0-9A-Fa-f]{3,8}\b|rgba?\([^)]*\))[^"\n]*)"/g
)) {
  const prop = kebab(m[1]);
  const value = m[2];
  const next = mapValue(prop, value);
  if (next === null) continue;
  const decl = `${prop}:${value}`;
  inlineRules.set(
    decl,
    `${SCOPE} :is([style^=${cssStr(decl)}], [style*=${cssStr(`;${decl}`)}])${OUTSIDE_DARK}{ ${prop}:${next} !important; }`
  );
}

// SVG presentation attributes lose to any CSS, so no !important. fill is only
// mapped on shapes: a white fill on <text>/<use> is a glyph on a coloured
// shape and must stay white.
const SHAPES = ":is(rect,circle,ellipse,path,polygon,polyline,line)";
// <g> passes its fill down to the <text> inside it, and <use> draws glyphs
// (logo marks, the wordmark), so both are mapped as text.
const TEXTISH = ":is(text,tspan,g,use)";
const svgRules = new Map();
const addSvgRule = (prop, value, target, text) => {
  const next = mapValue(prop, value, text);
  if (next === null) return;
  svgRules.set(
    `${prop}=${value}@${target}`,
    `${SCOPE} ${target}[${prop}=${cssStr(value)} i]${OUTSIDE_DARK}{ ${prop}:${next}; }`
  );
};
// Every hex colour the bundle defines, wherever it appears (literal attribute,
// constant, data row): fill={row.color} can't be traced statically, and a rule
// for a colour that is never used as a fill simply never matches.
const ALL_HEX = new Set(
  [...bundle.matchAll(/"(#[0-9A-Fa-f]{3}|#[0-9A-Fa-f]{6})"/g)].map((m) => m[1])
);
for (const [prop, value] of [...ALL_HEX].flatMap((v) => [
  ["fill", v],
  ["stroke", v],
])) {
  if (prop === "fill") {
    // Shapes: light surfaces darken. Text: dark ink lightens, and a white
    // glyph on a coloured shape stays white.
    addSvgRule(prop, value, SHAPES, false);
    addSvgRule(prop, value, TEXTISH, true);
  } else {
    addSvgRule(prop, value, "*", false);
  }
}

const TOKENS = `${SCOPE} {
  &{
    color-scheme: dark;
    /* Page tokens -> the brand's own dark palette (brand.md Midnight family). */
    --bg: var(--dark);
    --ink: var(--dark-ink);
    --grey: var(--dark-grey);
    --soft: color-mix(in oklab, var(--dark-ink) 65%, var(--dark-grey));
    --line: var(--dark-line);
    --panel: var(--dark-2);
    --hover: color-mix(in oklab, var(--dark-2) 65%, var(--dark-line));
    --cloud: var(--dark-2);
    --accent-soft: color-mix(in oklab, var(--accent) 24%, var(--dark));
    --g: color-mix(in oklab, #16733E 55%, white);
    --g-bg: color-mix(in oklab, #16733E 26%, var(--dark));
    --r: color-mix(in oklab, #B42318 55%, white);
    --r-bg: color-mix(in oklab, #B42318 26%, var(--dark));
    --y: color-mix(in oklab, #8F5E00 50%, white);
    --y-bg: color-mix(in oklab, #8F5E00 26%, var(--dark));
  }
  /* Product mock-ups (.u) use their own palette; same treatment. */
  .u{
    --u-ink: var(--dark-ink);
    --u-2: color-mix(in oklab, var(--dark-ink) 60%, var(--dark-grey));
    --u-3: var(--dark-grey);
    --u-line: var(--dark-line);
    --u-sub: color-mix(in oklab, var(--dark-line) 70%, var(--dark-2));
    --u-bg: var(--dark-2);
    --u-blue-25: color-mix(in oklab, var(--u-blue) 14%, var(--dark));
    --u-blue-50: color-mix(in oklab, var(--u-blue) 24%, var(--dark));
    --u-g: color-mix(in oklab, #0E774C 55%, white);
    --u-g-bg: color-mix(in oklab, #0E774C 26%, var(--dark));
    --u-y: color-mix(in oklab, #94660C 50%, white);
    --u-y-bg: color-mix(in oklab, #94660C 26%, var(--dark));
    --u-r: color-mix(in oklab, #C13539 55%, white);
    --u-r-bg: color-mix(in oklab, #C13539 26%, var(--dark));
  }
  /* Partner logos are other companies' artwork, some of it dark-on-transparent:
     sit every logo on a light tile so none disappears into the page. */
  .logos img{ background: var(--dark-ink); padding: 4px; }
  /* Same for the competitor logo tile on /compare cards. */
  .vsl-t.them{ background: var(--dark-ink); }
  /* Theme switch: show the option that leads AWAY from the scheme on screen. */
  .ns-when-dark{ display: contents; }
  .ns-when-light{ display: none; }
}`;

// Unscoped: needed whichever theme is on screen.
const BASE = `/* Theme switch, light (the default): hide the dark-only option. */
.ns-when-dark{ display: none; }

/* The root element decides the canvas, scrollbars and form controls, so it
   follows the marketing theme too. !important because next-themes (the app's
   theme) writes an inline color-scheme on <html>. */
:root:has([data-ns-theme="light"]){ color-scheme: light !important; }
:root:has([data-ns-theme="dark"]){ color-scheme: dark !important; }
:root:has([data-ns-theme="system"]){ color-scheme: light dark !important; }`;

const header = `/* GENERATED by scripts/gen-ns-dark-css.mjs from ns.css. Do not edit by hand:
   change the generator (tokens live there) and re-run it.
   Dark theme for the marketing site: active under [data-ns-theme="dark"],
   and under [data-ns-theme="system"] when the OS prefers dark. */`;

const inline = [
  "/* Inline style={{ }} colours from site-bundle.jsx. */",
  ...inlineRules.values(),
  "",
  "/* SVG fill/stroke attributes from site-bundle.jsx. */",
  ...svgRules.values(),
].join("\n");

const body = `${TOKENS}\n\n${dark.toString()}\n\n/* Feature stylesheets. */\n${extraSheets}\n\n${inline}`;
const systemBody = body.replaceAll(SCOPE, SYSTEM_SCOPE);
if (systemBody.includes(SCOPE))
  throw new Error("SCOPE left in the system copy");
writeFileSync(
  OUT,
  `${header}\n\n${BASE}\n\n/* Chosen: dark. */\n${body}\n\n` +
    `/* No choice made, OS prefers dark. */\n@media (prefers-color-scheme: dark) {\n${systemBody}\n}\n`
);
console.log(
  `[gen-ns-dark-css] ${mapped} stylesheet declarations, ${inlineRules.size} inline styles, ` +
    `${svgRules.size} SVG attributes mapped -> ${OUT}`
);
