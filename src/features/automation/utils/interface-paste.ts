import { toJson } from "@/automation/utils/interface-paste-scanner";

/**
 * Parse an ABI or IDL the way people actually have one to hand.
 *
 * WHY STRICT JSON.parse IS THE WRONG GATE
 *
 * An ABI lives in three places and only two of them are JSON. Etherscan gives
 * you JSON; Foundry's `out/*.json` gives you JSON; but the copy most developers
 * reach for first is the one already in their frontend -
 *
 *     export const goldgardHookAbi = [
 *       { type: "function", name: "premiumBps", inputs: [], ... },
 *     ] as const;
 *
 * - which is a TypeScript object literal: unquoted keys, trailing commas, often
 * single quotes and comments. `JSON.parse` rejects it at the first key with
 * "Expected property name or '}' at position 10", which is accurate and tells
 * the user nothing about what to do. They then have to hand-edit a
 * thousand-line file to add quotes. That is a terrible way to spend an evening
 * and an excellent way to introduce a typo we then store for everyone.
 *
 * WHY THIS IS A SCANNER AND NOT `eval` OR `new Function`
 *
 * The obvious way to read a JS literal is to execute it. This text is pasted
 * from an explorer, a chat message, or a repo nobody here has read - executing
 * it would be arbitrary code execution triggered by a paste. So this walks the
 * characters and rewrites them instead. It cannot run anything.
 *
 * WHY IT IS ALSO NOT A REGEX
 *
 * Every transform here is conditional on NOT being inside a string, and a
 * string in an ABI can contain `:`, `,`, `//` and braces - a `name` can be any
 * identifier the author chose. A regex has no notion of that context, so it
 * would corrupt exactly the fields we most need intact. The scanner tracks
 * string state, which is the whole reason it exists.
 */

export type JsonishResult =
  | { ok: true; value: unknown; usedFallback: boolean }
  | { ok: false; message: string };

/**
 * Try strict JSON first, then the tolerant path. `usedFallback` lets the UI say
 * that the paste was read as a JS literal, so a normalised save is never
 * silent - the user should know the stored artifact is not byte-identical to
 * what they pasted.
 */
export function parseJsonish(text: string): JsonishResult {
  const trimmed = text.trim();
  if (!trimmed) return { ok: false, message: "Nothing pasted yet." };

  try {
    return { ok: true, value: JSON.parse(trimmed), usedFallback: false };
  } catch (strictError) {
    try {
      return {
        ok: true,
        value: JSON.parse(toJson(trimmed)),
        usedFallback: true,
      };
    } catch {
      // Report the STRICT error, not the fallback's. The fallback ran over
      // rewritten text, so its positions refer to a string the user has never
      // seen and cannot navigate to.
      return {
        ok: false,
        message:
          strictError instanceof Error ? strictError.message : "Not valid JSON",
      };
    }
  }
}
