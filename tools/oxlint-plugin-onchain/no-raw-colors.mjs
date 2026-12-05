// Design tokens only (CLAUDE.md Section 0, directive 7): no raw Tailwind palette
// classes, white/black or arbitrary color values in components. The file
// allowlist lives in .oxlintrc.json as an override that turns this rule off.

const PALETTE =
  /(^|[^\w-])(bg|text|border|ring|fill|stroke|from|to|via|outline|divide|placeholder|decoration|shadow|accent|caret)-(red|green|blue|yellow|orange|amber|emerald|rose|sky|indigo|purple|violet|pink|teal|cyan|lime|slate|gray|zinc|neutral|stone)-[0-9]{2,3}(?![0-9])/;
const WHITE_BLACK =
  /(^|[^\w-])(bg|text|border|ring|fill|stroke|outline|divide|from|to|via)-(white|black)(?![\w-])/;
// A color literal anywhere inside an arbitrary value: bg-[#fff],
// shadow-[0_8px_24px_rgba(...)], bg-[linear-gradient(...#fff...)].
const ARBITRARY_COLOR =
  /-\[[^\]]*(#[0-9a-fA-F]{3,8}(?![\w-])|(rgba?|hsla?|oklch|oklab)\()/;

const CHECKS = [
  [
    PALETTE,
    "Raw palette color. Use a semantic token (text-success, bg-muted, border-border, ...) - CLAUDE.md directive 7.",
  ],
  [
    WHITE_BLACK,
    "text-white / bg-black and friends don't follow the theme. Use primary-foreground, on-status, card, foreground, ... - CLAUDE.md directive 7.",
  ],
  [
    ARBITRARY_COLOR,
    "Arbitrary color value. Add a token in globals.css instead - CLAUDE.md directive 7.",
  ],
];

export const noRawColors = {
  meta: { type: "problem", schema: [] },
  create(context) {
    const check = (node, text) => {
      for (const [regex, message] of CHECKS) {
        if (regex.test(text)) {
          context.report({ node, message });
        }
      }
    };
    return {
      Literal(node) {
        if (typeof node.value === "string") check(node, node.value);
      },
      TemplateElement(node) {
        check(node, node.value.raw);
      },
    };
  },
};
