import { DefinitionGrid, SettingsCard, StatusPill } from "../settings-card";

/** A static descriptor of how the platform links wallets to identities. */
const ZeroKnowledgeIdentityCard = () => (
  <SettingsCard
    title="Zero-knowledge identity"
    description="How wallets link to email and socials"
    action={<StatusPill tone="success">Active</StatusPill>}
  >
    <p className="max-w-3xl text-sm leading-6 text-muted-foreground">
      Wallet&#8596;identity links are captured with explicit opt-in and verified
      with zero-knowledge proofs. You can message a wallet without ever seeing
      the proof&apos;s underlying identity, and the raw link is never exposed to
      other tools.
    </p>
    <DefinitionGrid
      className="mt-6"
      items={[
        {
          label: "Link verification",
          value: (
            <span className="flex flex-wrap items-center gap-2">
              Zero-knowledge proof of opt-in
              <StatusPill tone="success">ZK-verified</StatusPill>
            </span>
          ),
        },
        {
          label: "Raw identity exposure",
          value:
            "Never - message a wallet without seeing the underlying identity",
        },
      ]}
    />
  </SettingsCard>
);

export default ZeroKnowledgeIdentityCard;
