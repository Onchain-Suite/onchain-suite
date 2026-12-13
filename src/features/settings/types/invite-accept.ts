import type { AcceptInviteResult } from "./organization-members";

/** Where the accept-invite screen is, one phase at a time. */
export type AcceptState =
  | { phase: "checking" }
  | { phase: "accepting" }
  | { phase: "success"; result: AcceptInviteResult }
  | { phase: "error"; title: string; message: string };

export type AcceptErrorState = Extract<AcceptState, { phase: "error" }>;
