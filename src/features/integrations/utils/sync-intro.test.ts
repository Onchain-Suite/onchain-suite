import { describe, expect, it } from "vitest";

import { connectorFor } from "../data/connectors";
import { syncIntro } from "./sync-intro";

const intro = (id: string) => {
  const def = connectorFor(id);
  if (!def) throw new Error(`no connector ${id}`);
  return syncIntro(def);
};

describe("syncIntro", () => {
  it("says a table is pulled in and matched", () => {
    for (const id of ["dune", "googlesheets"]) {
      expect(intro(id)).toMatch(/Pull the rows in as contacts/);
    }
  });

  it("says a user directory keeps itself current", () => {
    for (const id of ["privy", "clerk", "dynamic", "thirdweb"]) {
      expect(intro(id)).toMatch(/users sync every 6 hours/);
    }
  });

  it("says thirdweb brings every wallet, with handles only when there are some", () => {
    const text = intro("thirdweb");
    expect(text).toMatch(/^Every in-app wallet in your thirdweb project/);
    expect(text).toMatch(/when the user signed in with one/);
    expect(text).toMatch(/New thirdweb users sync every 6 hours/);
    // The lead is thirdweb's own; the other directories keep their sentence.
    expect(intro("privy")).toBe(
      "New Privy users sync every 6 hours. Sync now to pull everyone in straight away."
    );
  });

  it("says the RPC source reads the whole history once, then only new blocks", () => {
    const text = intro("rpc");
    expect(text).toMatch(/whole history/);
    expect(text).toMatch(/new blocks are read every 6 hours/);
    // It is not a table of rows, and no longer a recent window.
    expect(text).not.toMatch(/rows|2,000/);
  });

  it("says a directory with no schedule is a one-off pull", () => {
    expect(intro("formo")).toMatch(/Pull everyone Formo holds/);
    expect(intro("subgraph")).toMatch(/Pull everyone Subgraph holds/);
  });

  it("says GA4 reads a report window, not a contract or a table", () => {
    const text = intro("ga4");
    expect(text).toMatch(/every 6 hours/);
    expect(text).toMatch(/24 to 48 hours/);
    expect(text).not.toMatch(/contract|rows/);
  });
});
