export const RETENTION_LABEL = "Until opt-out";

export const CONSENT_COPY = `By linking your wallet you agree that OnchainSuite may associate this wallet address with the contact channels you verify (email, X, Farcaster) so the projects you opt into can message you.

The link is stored off-chain and encrypted. Your wallet address is treated as personal data. You can withdraw consent at any time - a self-serve unsubscribe purges the link and stops all messaging on the affected channels.`;

export const REVEAL_EMAILS_TOASTS = {
  visible: "Contact emails are now visible in the dashboard.",
  hidden: "Contact emails are now hidden.",
  failed: "Couldn't update the setting.",
} as const;
