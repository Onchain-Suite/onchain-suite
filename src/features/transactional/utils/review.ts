/*
 * The editor's deliverability review (2.7 demo checklist), read from the draft
 * as it stands. Pure. It advises and never blocks publishing: the backend
 * scores promotional wording on every send and flags it for review, and a
 * receipt that mentions a code is still a receipt.
 */

import type { TemplateContent } from "../contracts";
import { undeclaredVariables, usedVariables } from "./templates";

export type CheckState = "pass" | "warn" | "fail";

export interface ReviewCheck {
  id:
    | "neutral"
    | "subject"
    | "text"
    | "tags"
    | "links"
    | "images"
    | "size"
    | "domain";
  label: string;
  state: CheckState;
  /** What to do about it; absent when it passes. */
  detail?: string;
}

/** Gmail clips a message past about 102 KB of HTML. */
export const CLIP_BYTES = 102 * 1024;
/** Most inboxes cut a subject off past this on a phone. */
export const SUBJECT_MAX = 78;

/*
 * The same tells the backend's promo score looks for (content-review/
 * promo-score.ts), counted by presence. Shown so a writer sees them before
 * an operator does.
 */
const PROMO: [RegExp, string][] = [
  [/\b\d{1,3}\s?% off\b/i, "a percentage off"],
  [/\b(sale|discount|special offer|deal of)\b/i, "sale wording"],
  [/\b(coupon|promo code|use code)\b/i, "a coupon code"],
  [
    /\b(hurry|last chance|act now|ends (today|tonight)|only \d+ left)\b/i,
    "urgency",
  ],
  [/\b(shop now|buy now|order now|claim your)\b/i, "a sales call to action"],
  [/\bunsubscribe\b/i, "unsubscribe wording"],
  [/\b(giveaway|win a|free gift)\b/i, "a giveaway"],
];

const bytes = (s: string) => new TextEncoder().encode(s).length;

const hostOf = (url: string): string | null => {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
};

const onDomain = (host: string, domain: string) =>
  host === domain || host.endsWith(`.${domain}`);

export interface ReviewContext {
  /** Verified sending domains of the workspace; empty when none or unknown. */
  verifiedDomains: readonly string[];
}

export function reviewTemplate(
  draft: Pick<TemplateContent, "subject" | "html" | "text" | "variables">,
  ctx: ReviewContext
): ReviewCheck[] {
  const html = draft.html ?? "";
  const text = draft.text ?? "";
  const all = `${draft.subject}\n${html}\n${text}`;
  const checks: ReviewCheck[] = [];

  const promo = PROMO.filter(([re]) => re.test(all)).map(([, what]) => what);
  checks.push({
    id: "neutral",
    label: "Neutral wording, nothing promotional",
    state: promo.length ? "warn" : "pass",
    ...(promo.length
      ? {
          detail: `It reads like marketing (${promo.join(", ")}). Keep transactional mail to the facts of the person's own account.`,
        }
      : {}),
  });

  const subject = draft.subject.trim();
  checks.push({
    id: "subject",
    label: "A subject inboxes will not cut off",
    state: !subject ? "fail" : subject.length > SUBJECT_MAX ? "warn" : "pass",
    ...(!subject
      ? { detail: "Add a subject." }
      : subject.length > SUBJECT_MAX
        ? { detail: `Phones cut it off after about ${SUBJECT_MAX} characters.` }
        : {}),
  });

  checks.push({
    id: "text",
    label: "A plain-text version",
    state: text.trim() ? "pass" : "warn",
    ...(text.trim()
      ? {}
      : {
          detail:
            "Some inboxes and screen readers show only the plain text. Add one.",
        }),
  });

  const undeclared = undeclaredVariables(draft.variables, usedVariables(draft));
  checks.push({
    id: "tags",
    label: "Every tag can be filled",
    state: undeclared.length ? "warn" : "pass",
    ...(undeclared.length
      ? {
          detail: `${undeclared.map((n) => `{{ ${n} }}`).join(", ")} ${undeclared.length === 1 ? "is" : "are"} not declared, so ${undeclared.length === 1 ? "it renders" : "they render"} blank unless the send passes ${undeclared.length === 1 ? "it" : "them"}.`,
        }
      : {}),
  });

  if (html.trim()) {
    const hrefs = [...html.matchAll(/href\s*=\s*["']([^"']+)["']/gi)].map(
      (m) => m[1]
    );
    const web = hrefs.filter((h) => /^https?:/i.test(h));
    const insecure = web.filter((h) => /^http:/i.test(h));
    const foreign =
      ctx.verifiedDomains.length > 0
        ? web.filter((h) => {
            const host = hostOf(h);
            return host
              ? !ctx.verifiedDomains.some((d) =>
                  onDomain(host, d.toLowerCase())
                )
              : false;
          })
        : [];
    checks.push({
      id: "links",
      label: "Links use https and your own domain",
      state: insecure.length || foreign.length ? "warn" : "pass",
      ...(insecure.length
        ? { detail: "Use https for every link." }
        : foreign.length
          ? {
              detail:
                "Links to another domain than the one you send from can look like phishing.",
            }
          : {}),
    });

    const imgs = html.match(/<img\b[^>]*>/gi) ?? [];
    const noAlt = imgs.filter((tag) => !/\balt\s*=/i.test(tag)).length;
    checks.push({
      id: "images",
      label: "Images have alt text",
      state: noAlt ? "warn" : "pass",
      ...(noAlt
        ? {
            detail: `${noAlt} image${noAlt === 1 ? " has" : "s have"} no alt text, which is all some inboxes show.`,
          }
        : {}),
    });

    const size = bytes(html);
    checks.push({
      id: "size",
      label: "Under 102 KB, so Gmail shows it whole",
      state: size > CLIP_BYTES ? "warn" : "pass",
      ...(size > CLIP_BYTES
        ? {
            detail: `The HTML is ${Math.round(size / 1024)} KB. Gmail hides what comes after about 102 KB.`,
          }
        : {}),
    });
  }

  checks.push({
    id: "domain",
    label: "Sending domain verified",
    state: ctx.verifiedDomains.length ? "pass" : "warn",
    ...(ctx.verifiedDomains.length
      ? {}
      : { detail: "Verify a sending domain before this can be sent." }),
  });

  return checks;
}
