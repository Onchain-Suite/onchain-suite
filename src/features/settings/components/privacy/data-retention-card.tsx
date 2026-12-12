import { DefinitionGrid, SettingsCard, StatusPill } from "../settings-card";
import { RETENTION_LABEL } from "@/settings/constants/privacy";

const DataRetentionCard = () => (
  <SettingsCard
    title="Data & retention"
    description="GDPR-aligned handling of wallet&#8596;email links"
  >
    <DefinitionGrid
      items={[
        {
          label: "Link storage",
          value: "Off-chain, encrypted · deletable on request",
        },
        { label: "Retention window", value: RETENTION_LABEL },
        {
          label: "Wallet addresses = personal data",
          value: (
            <span className="flex flex-wrap items-center gap-2">
              Treated as PII
              <StatusPill tone="success">Compliant</StatusPill>
            </span>
          ),
        },
        {
          label: "Right to erasure",
          value: "Self-serve unsubscribe purges the link",
        },
      ]}
    />
    <p className="mt-4 text-xs text-muted-foreground">
      These policies are managed by the platform and aren&apos;t configurable
      in-app yet.
    </p>
  </SettingsCard>
);

export default DataRetentionCard;
