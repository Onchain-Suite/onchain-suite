import { isJsonObject } from "@/lib/utils";

import type { SlackAlertRule, SlackAlertThreshold } from "../contracts";

/* The large-transfer alert's threshold: reading it from the server and
 * checking what someone typed before it is saved. Pure: no React, no network. */

/** The only topic with a threshold. */
export const THRESHOLD_TOPIC = "wallet.large_transfer";

const ADDRESS = /^0x[0-9a-fA-F]{40}$/;
const DECIMAL = /^\d+(\.\d+)?$/;

/** What is typed in the three fields, as typed. */
export interface ThresholdDraft {
  minUsd: string;
  tokenAddress: string;
  minTokenAmount: string;
}

export interface ThresholdErrors {
  minUsd?: string;
  tokenAddress?: string;
  minTokenAmount?: string;
  /** About the whole threshold, not one field. */
  form?: string;
}

export type ThresholdCheck =
  | { ok: true; threshold: SlackAlertThreshold | null }
  | { ok: false; errors: ThresholdErrors };

export function toSlackThreshold(raw: unknown): SlackAlertThreshold | null {
  if (!isJsonObject(raw)) return null;
  const minUsd =
    typeof raw.minUsd === "number" && Number.isFinite(raw.minUsd)
      ? raw.minUsd
      : null;
  const tokenAddress =
    typeof raw.tokenAddress === "string" && raw.tokenAddress
      ? raw.tokenAddress
      : null;
  const minTokenAmount =
    typeof raw.minTokenAmount === "string" && raw.minTokenAmount
      ? raw.minTokenAmount
      : null;
  return minUsd === null && tokenAddress === null && minTokenAmount === null
    ? null
    : { minUsd, tokenAddress, minTokenAmount };
}

/** Does the rule have a limit to post on? An enabled large-transfer rule
 *  needs one, or the server refuses it. */
export function hasThreshold(rule: SlackAlertRule): boolean {
  const t = rule.threshold;
  if (!t) return false;
  return (
    t.minUsd !== null || (t.tokenAddress !== null && t.minTokenAmount !== null)
  );
}

export function toThresholdDraft(
  t: SlackAlertThreshold | null | undefined
): ThresholdDraft {
  return {
    minUsd:
      t?.minUsd === null || t?.minUsd === undefined ? "" : String(t.minUsd),
    tokenAddress: t?.tokenAddress ?? "",
    minTokenAmount: t?.minTokenAmount ?? "",
  };
}

/**
 * Checks the three fields the way the server does: a positive USD amount,
 * a `0x` address of 40 hex characters, a positive decimal token amount, the
 * token and its amount together, and at least one limit while the alert is on.
 * All empty while off clears the threshold.
 */
export function checkThreshold(
  draft: ThresholdDraft,
  enabled: boolean
): ThresholdCheck {
  const errors: ThresholdErrors = {};
  const usd = draft.minUsd.trim();
  const address = draft.tokenAddress.trim();
  const amount = draft.minTokenAmount.trim();

  const minUsd = usd ? Number(usd) : null;
  if (minUsd !== null && !(Number.isFinite(minUsd) && minUsd > 0))
    errors.minUsd = "Enter a USD amount above 0.";
  if (address && !ADDRESS.test(address))
    errors.tokenAddress = "Enter a contract address: 0x then 40 characters.";
  if (amount && !(DECIMAL.test(amount) && Number(amount) > 0))
    errors.minTokenAmount = "Enter an amount above 0, like 1000 or 2.5.";
  if (address && !amount && !errors.tokenAddress)
    errors.minTokenAmount = "Add the minimum amount of this token.";
  if (amount && !address && !errors.minTokenAmount)
    errors.tokenAddress = "Add the token contract this amount is in.";
  if (Object.keys(errors).length > 0) return { ok: false, errors };

  if (!usd && !address && !amount) {
    return enabled
      ? {
          ok: false,
          errors: {
            form: "Set a minimum USD value or a token and amount, or turn this alert off.",
          },
        }
      : { ok: true, threshold: null };
  }
  return {
    ok: true,
    threshold: {
      minUsd,
      tokenAddress: address || null,
      minTokenAmount: amount || null,
    },
  };
}
