"use client";

import { createContext, useContext } from "react";

/**
 * How much a connect panel says about itself (who connects, what we read).
 * - `full`: outside a connect dialog (the email editor, settings), the
 *   panel's own intro and facts list, as before.
 * - `compact`: inside a connect dialog, whose title and sentence already say
 *   what happens: one "Who should connect" line, no intro.
 * - `none`: the dialog lists the facts itself (the apps in Sources).
 */
export type ConnectFactsMode = "full" | "compact" | "none";

export const ConnectFactsContext = createContext<ConnectFactsMode>("full");

/** The facts mode of the nearest connect dialog, `full` outside one. */
export const useConnectFacts = (): ConnectFactsMode =>
  useContext(ConnectFactsContext);
