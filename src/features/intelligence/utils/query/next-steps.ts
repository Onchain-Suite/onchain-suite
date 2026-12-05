import { base58DecodedLength } from "./base58";
import { normalizeStructuredRows } from "./result-shaping";
import { columnsFromRows } from "./row-cells";
import {
  AUDIENCE_COLUMN_HINTS,
  BASE58_ADDRESS_RE,
  EVM_ADDRESS_RE,
  WALLET_COLUMN_HINTS,
} from "@/features/intelligence/constants/query";
import type { IntelligenceAgentStructuredResult } from "@/features/intelligence/intelligence.service";
import type {
  ChatMessage,
  NextStep,
} from "@/features/intelligence/types/query";

const SOLANA_PUBKEY_BYTES = 32;

const IN_APP_STEP: NextStep = {
  label: "Yes, draft the in-app message",
  prompt: "Yes - draft that in-app message for the cohort and propose it.",
};
const CAMPAIGN_STEP: NextStep = {
  label: "Yes, propose that campaign",
  prompt:
    "Yes - save the cohort as a segment and propose that campaign for my approval.",
};

export const answerTargetsAudience = (
  structured?: IntelligenceAgentStructuredResult | null
): boolean => {
  if (!structured) return false;
  const columns = columnsFromRows(normalizeStructuredRows(structured.rows)).map(
    (c) => c.toLowerCase()
  );
  return columns.some((c) =>
    AUDIENCE_COLUMN_HINTS.some((hint) => c.includes(hint))
  );
};

/** EVM (0x + 40 hex) or a Solana public key (base58 that decodes to 32 bytes). */
export const isWalletAddress = (value: unknown): value is string => {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (EVM_ADDRESS_RE.test(trimmed)) return true;
  return (
    BASE58_ADDRESS_RE.test(trimmed) &&
    base58DecodedLength(trimmed) === SOLANA_PUBKEY_BYTES
  );
};

/** The distinct wallet addresses in an answer's rows, so an audience answer can
 *  become a segment even when it has no queryId (agentic/onchain answers). Only
 *  values that actually look like an address are taken, so a contact_id or a
 *  label column never leaks in as a fake wallet. */
export const extractWalletsFromMessage = (message: ChatMessage): string[] => {
  const structured = message.structuredResult;
  if (!structured) return [];
  const rows = normalizeStructuredRows(structured.rows);
  const walletColumns = columnsFromRows(rows).filter((column) => {
    const lc = column.toLowerCase();
    return WALLET_COLUMN_HINTS.some((hint) => lc.includes(hint));
  });
  const out = new Set<string>();
  for (const row of rows) {
    for (const column of walletColumns) {
      const value = row[column];
      if (isWalletAddress(value)) out.add(value.trim());
    }
  }
  return [...out];
};

/**
 * Recommended next steps under an answer, in the spirit of Claude Code's
 * follow-ups: turn every result into an obvious next action. When the answer
 * names an audience (wallets / contacts) the actions are the ones that move the
 * needle - a follow-up email, an in-app message, saving the list; the write ones
 * flow back through the agent's confirm gate, so nothing sends without approval.
 * Otherwise they are analytical follow-ups that deepen the same thread.
 */
export const buildNextSteps = (message: ChatMessage): NextStep[] => {
  const structured = message.structuredResult;
  const kind = structured?.kind;
  // The approve/decline card already IS the next step.
  if (kind === "proposed_action") return [];

  // Track the conversation: when the agent ends by OFFERING an action (a
  // question mentioning a campaign or a Play), suggest taking it rather than
  // repeating the last question. This is what makes the ghost text feel live.
  const content = (message.content ?? "").toLowerCase();
  const asksQuestion = content.includes("?");
  const offersInApp = asksQuestion && content.includes("in-app");
  const offersCampaign = asksQuestion && content.includes("campaign");
  // Both channels named: offer both rather than guess which one was meant.
  if (offersInApp && offersCampaign) return [IN_APP_STEP, CAMPAIGN_STEP];
  if (offersInApp) {
    return [
      IN_APP_STEP,
      {
        label: "Do an email instead",
        prompt:
          "Instead, draft an email campaign for that cohort and propose it.",
      },
    ];
  }
  if (offersCampaign) {
    return [
      CAMPAIGN_STEP,
      {
        label: "Draft an in-app message instead",
        prompt:
          "Instead, draft an in-app message for that cohort and propose it.",
      },
    ];
  }
  if (
    asksQuestion &&
    (content.includes("segment") ||
      content.includes("audience") ||
      content.includes("build the"))
  ) {
    return [
      {
        label: "Yes, build the segment",
        prompt: "Yes - save that cohort as an audience segment.",
      },
      {
        label: "Then propose a campaign",
        prompt: "Then propose a campaign to that segment for my approval.",
      },
    ];
  }
  if (
    asksQuestion &&
    (content.includes("automation") || content.includes(" play"))
  ) {
    return [
      {
        label: "Yes, fork that Play",
        prompt:
          "Yes - fork a suitable automation Play into a draft for that cohort.",
      },
      {
        label: "Run it as a campaign instead",
        prompt:
          "Instead, propose an email campaign for that cohort for my approval.",
      },
    ];
  }
  // Any other closing question: a plain affirmative always follows the thread.
  if (asksQuestion) {
    return [
      { label: "Yes, go ahead", prompt: "Yes, go ahead with that." },
      {
        label: "What else stands out?",
        prompt: "Not right now - what else stands out in this data?",
      },
    ];
  }

  if (kind === "retention_recommendations") {
    // Only offer "apply the top play" when the top recommendation actually
    // carries a Play id; otherwise it maps to a campaign, and suggesting a Play
    // leads to the "no Play id was returned" dead-end.
    const top =
      structured && Array.isArray(structured.rows)
        ? (structured.rows[0] as Record<string, unknown> | undefined)
        : undefined;
    const hasPlay =
      typeof top?.recommendedPlayId === "string" &&
      top.recommendedPlayId.length > 0;
    return hasPlay
      ? [
          {
            label: "Apply the top play",
            prompt:
              "Apply the top recommended retention play as a draft automation.",
          },
          {
            label: "Or propose the campaign",
            prompt:
              "Propose the top recommended retention campaign for my approval.",
          },
        ]
      : [
          {
            label: "Propose the top campaign",
            prompt:
              "Save the top cohort as a segment and propose its recommended campaign for my approval.",
          },
          {
            label: "Draft an in-app message",
            prompt:
              "Draft an in-app message for the top cohort and propose it.",
          },
        ];
  }
  if (answerTargetsAudience(structured)) {
    return [
      {
        label: "Draft a follow-up email",
        prompt:
          "Draft a follow-up email campaign for the contacts in that result and propose it.",
      },
      {
        label: "Send an in-app message",
        prompt: "Draft an in-app message for those wallets and propose it.",
      },
      {
        label: "Save as a segment",
        prompt: "Save those contacts as a new audience segment.",
      },
    ];
  }
  return [
    {
      label: "How do I retain these customers?",
      prompt:
        "Based on that, how can I retain these customers? Recommend concrete next steps.",
    },
    {
      label: "How can I boost deliverability?",
      prompt:
        "Given this data, how can I improve my email deliverability? Give specific fixes.",
    },
    {
      label: "Break it down further",
      prompt: "Break that result down by chain and by engagement level.",
    },
  ];
};
