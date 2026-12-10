import type { ConnectorDef } from "../types/connectors";

/**
 * What one user directory brings in, said ahead of the schedule sentence when
 * it is worth saying. thirdweb's users are wallets first: an email, a phone or
 * a handle is there only when the person signed in with one, and a wallet with
 * none of them is still a contact. Keyed by backend connector id.
 */
const DIRECTORY_BRINGS: Record<string, string> = {
  thirdweb:
    "Every in-app wallet in your thirdweb project comes in as a contact, with its email, phone and social handles when the user signed in with one.",
};

/**
 * What a source's sync does, said before it starts. Three kinds of source read
 * differently and the sentence has to be true of the one on screen:
 *
 *  - a table (a Dune query, a sheet) is re-read whole each time;
 *  - a user directory (Privy, Clerk, Fireblocks, thirdweb) is read whole once,
 *    then kept current by the server every 6 hours; one with no schedule
 *    (Formo, a subgraph) is a pull each time it is asked for;
 *  - a chain (the customer's RPC endpoint) is read from the contract's first
 *    block once, then only the new blocks every 6 hours.
 *
 * A source none of these fit (GA4 reads a rolling window of a report) says
 * its own sentence in `def.intro`.
 */
export function syncIntro(def: ConnectorDef): string {
  if (def.intro) return def.intro;
  if (def.action === "data-sync") {
    return def.scheduled
      ? "The first sync reads the contract's whole history, which can take a while on an old or busy contract. After that, new blocks are read every 6 hours."
      : "Pull the rows in as contacts. Rows already here are matched, not duplicated.";
  }
  const sentence = def.scheduled
    ? `New ${def.label} users sync every 6 hours. Sync now to pull everyone in straight away.`
    : `Pull everyone ${def.label} holds in as contacts. People already here are matched, not duplicated.`;
  const brings = Object.prototype.hasOwnProperty.call(DIRECTORY_BRINGS, def.id)
    ? DIRECTORY_BRINGS[def.id]
    : undefined;
  return brings ? `${brings} ${sentence}` : sentence;
}
