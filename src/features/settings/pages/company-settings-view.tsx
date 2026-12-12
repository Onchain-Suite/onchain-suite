"use client";

import { AiSettingsCard } from "../components/account/ai-settings-card";
import { BrandingCard } from "../components/account/branding-card";
import { ContractsCard } from "../components/account/contracts-card";
import { HoldoutCard } from "../components/account/holdout-card";
import { MessageLimitCard } from "../components/account/message-limit-card";
import { NftEnrichmentCard } from "../components/account/nft-enrichment-card";
import { ProfileCompletenessCard } from "../components/account/profile-completeness-card";
import { ProjectCard } from "../components/account/project-card";
import { RevenueEventsCard } from "../components/account/revenue-events-card";
import { SenderIdentitiesCard } from "../components/account/sender-identities-card";
import { SmartSendingCard } from "../components/account/smart-sending-card";
import {
  CONTRACTS_SECTION_ID,
  SENDER_ADDRESSES_SECTION_ID,
} from "@/settings/constants/account-sections";
import { useSectionDeepLink } from "@/settings/hooks/use-section-deep-link";

/**
 * Account settings - protocol identity, indexed contracts, branding, sender
 * addresses, and team. Reference-match flat cards; each card
 * owns its own real-API queries/mutations via {@link useAccountOrg}.
 */
export default function CompanySettingsView() {
  useSectionDeepLink();

  return (
    <div className="space-y-6">
      <ProfileCompletenessCard />
      <ProjectCard />
      <div id={CONTRACTS_SECTION_ID} className="scroll-mt-6">
        <ContractsCard />
      </div>
      <RevenueEventsCard />
      <NftEnrichmentCard />
      <BrandingCard />
      <div id={SENDER_ADDRESSES_SECTION_ID} className="scroll-mt-6">
        <SenderIdentitiesCard />
      </div>
      <SmartSendingCard />
      <HoldoutCard />
      <AiSettingsCard />
      <MessageLimitCard />
    </div>
  );
}
