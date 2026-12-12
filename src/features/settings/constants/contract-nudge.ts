/** Contracts card within the Account tab (scroll-anchored). */
export const SETTINGS_CONTRACTS_HREF =
  "/settings?tab=account&section=contracts";

export type ContractNudgeContext = "intelligence" | "automation";

interface NudgeCopy {
  title: string;
  body: string;
}

export const CONTRACT_NUDGE_COPY: Record<ContractNudgeContext, NudgeCopy> = {
  intelligence: {
    title: "Add a contract address to enrich your data",
    body: "The AI agent and SQL queries return real onchain metrics once we've indexed your protocol's contracts and enriched the holder wallets.",
  },
  automation: {
    title: "Add a contract address for onchain triggers",
    body: "Onchain triggers fire from wallet activity we enrich off your protocol's contracts. Add at least one so these steps have data to run on.",
  },
};
