import { ISSUE_HINTS } from "./builder-issues-hint-copy";

const normalize = (value: string) =>
  value.toLowerCase().replace(/[\s-]+/g, "_");

/**
 * "INVALID_EMAIL_CONFIG" → "Invalid email config". Only used when the backend
 * sent a code with no message.
 */
export const humanizeIssueCode = (code: string): string => {
  const words = normalize(code).split("_").filter(Boolean);
  if (words.length === 0) return "";
  const sentence = words.join(" ");
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
};

/**
 * Last-resort matching for a code we have never seen (the backend can add one
 * before this table catches up). Matches on tokens in the code, and gives up
 * rather than guessing when nothing fits.
 */
const FALLBACK_HINT_RULES: {
  when: (tokens: string) => boolean;
  hint: string;
}[] = [
  {
    when: (t) => t.includes("trigger") && t.includes("missing"),
    hint: ISSUE_HINTS.MISSING_TRIGGER,
  },
  { when: (t) => t.includes("empty"), hint: ISSUE_HINTS.EMPTY_FLOW },
  {
    when: (t) => t.includes("subject"),
    hint: ISSUE_HINTS.INVALID_EMAIL_SUBJECT,
  },
  { when: (t) => t.includes("email"), hint: ISSUE_HINTS.INVALID_EMAIL_CONFIG },
  {
    when: (t) => t.includes("wait") || t.includes("delay"),
    hint: ISSUE_HINTS.INVALID_WAIT_CONFIG,
  },
  {
    when: (t) => t.includes("branch"),
    hint: ISSUE_HINTS.INVALID_BRANCH_CONFIG,
  },
  {
    when: (t) => t.includes("webhook"),
    hint: ISSUE_HINTS.INVALID_WEBHOOK_CONFIG,
  },
  { when: (t) => t.includes("tag"), hint: ISSUE_HINTS.INVALID_TAG_CONFIG },
  {
    when: (t) => t.includes("defi") || t.includes("pool"),
    hint: ISSUE_HINTS.INVALID_DEFI_POOL,
  },
  {
    when: (t) => t.includes("campaign") || t.includes("dispatch"),
    hint: ISSUE_HINTS.INVALID_CAMPAIGN_DISPATCH_CONFIG,
  },
  {
    when: (t) => t.includes("disconnect") || t.includes("unreachable"),
    hint: ISSUE_HINTS.DISCONNECTED_NODES,
  },
  { when: (t) => t.includes("edge"), hint: ISSUE_HINTS.INVALID_EDGE },
  {
    when: (t) =>
      t.includes("watch") || t.includes("contract") || t.includes("event"),
    hint: ISSUE_HINTS.WATCH_NO_EVENT,
  },
];

/** The fix-it hint for an issue code, or "" when we have nothing useful. */
export const hintForIssue = (...codes: (string | undefined)[]): string => {
  for (const code of codes) {
    if (!code) continue;
    const exact = ISSUE_HINTS[code.trim().toUpperCase()];
    if (exact) return exact;
  }
  const tokens = normalize(codes.filter(Boolean).join("_"));
  if (tokens.length === 0) return "";
  return FALLBACK_HINT_RULES.find((rule) => rule.when(tokens))?.hint ?? "";
};
