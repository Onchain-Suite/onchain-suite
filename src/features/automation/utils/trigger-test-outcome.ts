import { asNumber } from "@/automation/utils/coerce";

export type OutcomeTone = "success" | "info" | "warning";

export interface Outcome {
  tone: OutcomeTone;
  message: string;
}

/**
 * What a test event did. The runtime always accepts the event, so a bare "sent"
 * tells the user nothing about whether the flow actually reacted: report the
 * three real outcomes distinctly instead.
 */
export const describeTestTriggerOutcome = (result: unknown): Outcome => {
  const record = result as Record<string, unknown> | undefined;
  const entries = asNumber(record?.entries);
  const matched = asNumber(record?.matchedAutomations);
  if (matched <= 0) {
    return {
      tone: "warning",
      message:
        "Test event delivered, but no live automation matched it. " +
        "Activate this flow, then check the trigger's chain, event and " +
        "contract line up with the test.",
    };
  }
  if (entries <= 0) {
    return {
      tone: "info",
      message:
        `Matched ${matched.toLocaleString()} automation${
          matched === 1 ? "" : "s"
        }, but nobody was enrolled. Re-entry or the frequency cap likely ` +
        "skipped this test contact.",
    };
  }
  return {
    tone: "success",
    message: `Test event enrolled ${entries.toLocaleString()} ${
      entries === 1 ? "entry" : "entries"
    } across ${matched.toLocaleString()} automation${
      matched === 1 ? "" : "s"
    }. Open the Entries tab to watch it run.`,
  };
};

export interface HealthFactorRunResult {
  positionsRead?: number;
  crossings?: number;
}

/**
 * The lending Health Factor run's two numbers are both actionable, so the
 * outcome distinguishes "read nothing" (bad pool/chain/no wallets) from "read
 * fine, nothing crossed".
 */
export const describeHealthFactorRun = (
  res: HealthFactorRunResult
): Outcome => {
  const positionsRead = res.positionsRead ?? 0;
  const crossings = res.crossings ?? 0;
  const positions = `${positionsRead} position${positionsRead === 1 ? "" : "s"}`;
  if (positionsRead === 0) {
    return {
      tone: "warning",
      message:
        "Ran, but read 0 positions - check the pool address and chain, and that at least one contact has a wallet.",
    };
  }
  if (crossings === 0) {
    return {
      tone: "success",
      message: `Read ${positions} - none crossed your threshold.`,
    };
  }
  return {
    tone: "success",
    message: `Read ${positions} - ${crossings} crossed and entered the flow.`,
  };
};

/** The warning shown when a publish / turn-on leaves triggers not live. */
export const describeSkippedWatches = (
  skipped: number,
  verb: "Published" | "Turned on"
): string => {
  const noun = skipped === 1 ? "trigger isn't" : "triggers aren't";
  return verb === "Published"
    ? `Published, but ${skipped} ${noun} live yet - see the issue list above the canvas.`
    : `Turned on, but ${skipped} ${noun} live - see the issue list above the canvas.`;
};
