import type { LoopStatus } from "../utils/loop-rows";

/** The Loops page's status chips; `all` is no status filter. */
export type LoopsFilter = "all" | LoopStatus;

export const LOOPS_FILTERS: readonly LoopsFilter[] = [
  "all",
  "active",
  "paused",
  "draft",
];

export const LOOPS_PER_PAGE = 10;

/** Wait this long after the last keystroke before searching. */
export const LOOPS_SEARCH_DEBOUNCE_MS = 350;

/** Longest search text kept in the URL; longer input is cut. */
export const LOOPS_SEARCH_MAX_LENGTH = 200;

export type LoopsView = "automations" | "stats";

export const LOOPS_DEFAULT_DESCRIPTION =
  "Messages that send themselves when someone does something: signs up, buys, goes quiet.";

export const LOOPS_FIRST_RUN_BODY =
  "A Loop moves each person through steps you set when something happens: a form submitted, someone added to a list, a call booked. Build one now and it starts the moment the first person comes in.";

export const LOOPS_FIRST_RUN_ON_CHAIN =
  "Mints, swaps and wallets going quiet can start a Loop too, once a contract is indexed.";
