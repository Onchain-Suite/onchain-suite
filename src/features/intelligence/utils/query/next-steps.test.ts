import { describe, expect, it } from "vitest";

import {
  answerTargetsAudience,
  buildNextSteps,
  extractWalletsFromMessage,
  isWalletAddress,
} from "./next-steps";
import type { ChatMessage } from "@/features/intelligence/types/query";

const EVM = "0x1111111111111111111111111111111111111111";
const SOL = "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU";

const assistant = (patch: Partial<ChatMessage>): ChatMessage => ({
  id: "m1",
  role: "assistant",
  content: "",
  ...patch,
});

describe("isWalletAddress", () => {
  it("accepts EVM and base58 addresses and rejects ids and labels", () => {
    expect(isWalletAddress(EVM)).toBe(true);
    expect(isWalletAddress(` ${SOL} `)).toBe(true);
    expect(isWalletAddress("contact_123")).toBe(false);
    expect(isWalletAddress(42)).toBe(false);
  });

  it("requires a base58 string to decode to exactly 32 bytes", () => {
    // 44 base58 characters that decode to 33 bytes: not a Solana public key.
    expect(isWalletAddress("z".repeat(44))).toBe(false);
    // 32 chars of valid base58 that decode to far fewer than 32 bytes.
    expect(isWalletAddress("2".repeat(32))).toBe(false);
    // A plain 32-char alphanumeric word that happens to be base58 only.
    expect(isWalletAddress("ProtocolTreasuryMultisigWalletXY")).toBe(false);
    expect(isWalletAddress("11111111111111111111111111111111")).toBe(true);
  });
});

describe("answerTargetsAudience", () => {
  it("is true when a wallet-like column exists", () => {
    expect(
      answerTargetsAudience({ kind: "generic_rows", rows: [{ Wallet: EVM }] })
    ).toBe(true);
  });

  it("is false for plain metrics and missing results", () => {
    expect(
      answerTargetsAudience({ kind: "generic_rows", rows: [{ count: 3 }] })
    ).toBe(false);
    expect(answerTargetsAudience(null)).toBe(false);
  });
});

describe("extractWalletsFromMessage", () => {
  it("returns distinct real addresses only", () => {
    const wallets = extractWalletsFromMessage(
      assistant({
        structuredResult: {
          kind: "token_holders",
          rows: [
            { holder: EVM, contact_id: "c1" },
            { holder: EVM },
            { holder: "Treasury Alpha" },
            { holder: SOL },
          ],
        },
      })
    );
    expect(wallets).toEqual([EVM, SOL]);
  });

  it("is empty with no structured result", () => {
    expect(extractWalletsFromMessage(assistant({}))).toEqual([]);
  });
});

describe("buildNextSteps", () => {
  it("returns nothing when the answer is a proposed action", () => {
    expect(
      buildNextSteps(
        assistant({
          structuredResult: { kind: "proposed_action", rows: [] },
        })
      )
    ).toEqual([]);
  });

  it("follows a closing question about a campaign", () => {
    const steps = buildNextSteps(
      assistant({ content: "Want me to set up a campaign for them?" })
    );
    expect(steps.map((s) => s.label)).toEqual([
      "Yes, propose that campaign",
      "Draft an in-app message instead",
    ]);
  });

  it("offers both next steps when in-app and campaign are both mentioned", () => {
    const steps = buildNextSteps(
      assistant({ content: "Send an in-app push or a campaign?" })
    );
    expect(steps.map((s) => s.label)).toEqual([
      "Yes, draft the in-app message",
      "Yes, propose that campaign",
    ]);
  });

  it("an in-app only question keeps the in-app branch", () => {
    const steps = buildNextSteps(
      assistant({ content: "Want me to send an in-app push?" })
    );
    expect(steps.map((s) => s.label)).toEqual([
      "Yes, draft the in-app message",
      "Do an email instead",
    ]);
  });

  it("offers a generic yes for any other question", () => {
    expect(
      buildNextSteps(assistant({ content: "Anything else?" }))[0].label
    ).toBe("Yes, go ahead");
  });

  it("offers audience actions for a wallet-bearing answer", () => {
    const steps = buildNextSteps(
      assistant({
        content: "Here are the holders.",
        structuredResult: {
          kind: "token_holders",
          rows: [{ holder: EVM, balance: 5 }],
        },
      })
    );
    expect(steps.map((s) => s.label)).toEqual([
      "Draft a follow-up email",
      "Send an in-app message",
      "Save as a segment",
    ]);
  });

  it("only suggests applying a play when the top row has a play id", () => {
    const withPlay = buildNextSteps(
      assistant({
        structuredResult: {
          kind: "retention_recommendations",
          rows: [{ recommendedPlayId: "play_1" }],
        },
      })
    );
    const without = buildNextSteps(
      assistant({
        structuredResult: {
          kind: "retention_recommendations",
          rows: [{ recommendedPlayId: "" }],
        },
      })
    );
    expect(withPlay[0].label).toBe("Apply the top play");
    expect(without[0].label).toBe("Propose the top campaign");
  });

  it("defaults to analytical follow-ups", () => {
    expect(
      buildNextSteps(assistant({ content: "17 subscribers." })).map(
        (s) => s.label
      )
    ).toEqual([
      "How do I retain these customers?",
      "How can I boost deliverability?",
      "Break it down further",
    ]);
  });
});
