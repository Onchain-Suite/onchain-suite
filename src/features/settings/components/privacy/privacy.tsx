import ConsentCard from "./consent-card";
import ContactEmailVisibilityCard from "./contact-email-visibility-card";
import DataRetentionCard from "./data-retention-card";
import ZeroKnowledgeIdentityCard from "./zero-knowledge-identity-card";

/**
 * Privacy & Identity settings - how wallets link to email/socials, how the
 * links are stored/retained, and what wallets consent to. These map to product
 * invariants (wallet-first, ZK-verified, GDPR-aligned).
 *
 * There is no read/write API for these policies yet, so apart from the email
 * visibility switch the cards are honest static descriptors of how the
 * platform handles wallet&#8596;identity links, not per-org telemetry. When a
 * policy API lands, these become live + editable.
 */
export default function PrivacyIdentitySettings() {
  return (
    <div className="space-y-6">
      <ContactEmailVisibilityCard />
      <ZeroKnowledgeIdentityCard />
      <DataRetentionCard />
      <ConsentCard />
    </div>
  );
}
