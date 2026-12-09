import { LIBRARY_EMAIL_TEMPLATES } from "@/templates";

// The automation Send-email action reuses the production Email Library
// templates so its fallback options match what users see in the email section
// (full branded HTML bodies + onchain merge variables), not throwaway stubs.
export const emailTemplates = LIBRARY_EMAIL_TEMPLATES.map((template) => ({
  id: template.id,
  name: template.name,
  subject: template.subject,
  category: template.category,
  previewText: template.previewText,
  body: template.html,
}));

// Last-resort fallback for the trigger contract picker - used only when both
// `GET /automations/builder/project-contracts` and the org's project settings
// return no contracts.
export const mockContracts = [
  {
    address: "0x8d35...12cf8",
    name: "Pudgy Penguins",
    chain: "Ethereum",
    users: 714,
  },
  { address: "0x49cf...A28B", name: "Clone X", chain: "Ethereum", users: 342 },
  { address: "0x3Bf2...5e9D", name: "Base Bridge", chain: "Base", users: 1247 },
];

// Fallback event list - used only when the on-chain event catalog
// (`GET /automations/builder/onchain/catalog`) is unavailable.
export const eventTypes = [
  "Transfer",
  "Mint",
  "Bridge",
  "Swap",
  "Approval",
  "Stake",
];
