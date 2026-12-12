import { parseJsonish } from "./interface-paste";

export type InterfaceFamily = "evm" | "solana";

/**
 * What we can tell about the pasted text without asking the server.
 *
 * `value` is carried on the valid case so the caller submits the artifact this
 * check actually approved. Re-parsing at submit time would be a second, subtly
 * different parse of the same text - and only one of the two would be the one
 * the user was shown a verdict on.
 */
export type InterfaceCheck =
  | { state: "empty" }
  | { state: "invalid"; message: string }
  | { state: "valid"; summary: string; value: unknown; normalised: boolean };

interface IdlShape {
  events?: unknown[];
  instructions?: unknown[];
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Solana has no ABI: a chain named "solana..." takes an IDL, everything else an ABI. */
export function interfaceFamily(chain: string): InterfaceFamily {
  return chain.toLowerCase().startsWith("solana") ? "solana" : "evm";
}

function checkEvm(parsed: unknown, normalised: boolean): InterfaceCheck {
  const abi = Array.isArray(parsed)
    ? parsed
    : (parsed as { abi?: unknown } | null)?.abi;
  if (!Array.isArray(abi)) {
    return {
      state: "invalid",
      message: 'An EVM ABI is a JSON array of fragments, or {"abi": [...]}.',
    };
  }
  const events = abi.filter(
    (entry) => (entry as { type?: string } | null)?.type === "event"
  ).length;
  if (events === 0) {
    // Caught here rather than server-side because it is the commonest
    // mistake - pasting the proxy's ABI, or a function-only fragment.
    return {
      state: "invalid",
      message:
        "That ABI has no events. Automations trigger on events, so check you pasted the right contract.",
    };
  }
  return {
    state: "valid",
    summary: `${plural(events, "event")} found`,
    value: abi,
    normalised,
  };
}

function checkSolana(parsed: unknown, normalised: boolean): InterfaceCheck {
  const idl = (parsed as { idl?: unknown } | null)?.idl ?? parsed;
  if (!idl || typeof idl !== "object" || Array.isArray(idl)) {
    return { state: "invalid", message: "An Anchor IDL is a JSON object." };
  }
  const record = idl as IdlShape;
  const events = Array.isArray(record.events) ? record.events.length : 0;
  const instructions = Array.isArray(record.instructions)
    ? record.instructions.length
    : 0;
  if (events + instructions === 0) {
    return {
      state: "invalid",
      message:
        "That IDL declares no events or instructions. Check you pasted a program IDL.",
    };
  }
  // Instructions are named as well as events: Solana triggers match an
  // instruction name, so a program with no events block is still usable.
  return {
    state: "valid",
    summary: `${plural(events, "event")}, ${plural(instructions, "instruction")}`,
    value: idl,
    normalised,
  };
}

/**
 * Checks a pasted ABI (EVM) or IDL (Solana). Accepts a JS/TS object literal as
 * well as JSON: the copy most people have to hand is the
 * `export const abi = [...] as const` in their own frontend.
 */
export function inspectInterface(
  text: string,
  family: InterfaceFamily
): InterfaceCheck {
  const trimmed = text.trim();
  if (!trimmed) return { state: "empty" };
  const read = parseJsonish(trimmed);
  // The parser reports JSON.parse's own message, which names the POSITION -
  // the single most useful thing when a paste was truncated.
  if (!read.ok) return { state: "invalid", message: read.message };
  return family === "evm"
    ? checkEvm(read.value, read.usedFallback)
    : checkSolana(read.value, read.usedFallback);
}
