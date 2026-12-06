import { useParams } from "next/navigation";
import { useMemo, useState } from "react";

import type { ProfileDetailTab } from "@/audience/constants/profile-detail";
import { useProfileDetailQueries } from "@/audience/hooks/use-profile-detail-queries";
import {
  deriveDisplayName,
  extractChain,
  extractWalletFields,
  isSyntheticWalletEmail,
  normalizeTags,
} from "@/audience/utils";
import {
  deriveEmailStats,
  deriveIntelligenceSegments,
  deriveOnchainSummary,
  deriveProfileAttributes,
} from "@/audience/utils/profile-detail-derive";

/** Queries plus every value the profile detail page derives from them. */
export function useProfileDetailData() {
  const params = useParams();
  const id = typeof params?.id === "string" ? params.id : "";
  const [activeTab, setActiveTab] = useState<ProfileDetailTab>("activity");

  const queries = useProfileDetailQueries(id, activeTab);
  const profile = queries.profile.data;
  const emailItems = queries.emails.data?.items;
  const transactionItems = queries.transactions.data?.items;
  const dappStats = queries.dappStats.data;

  const tags = useMemo(() => normalizeTags(profile?.tags), [profile?.tags]);
  const { walletFull, wallet } = useMemo(
    () => extractWalletFields(profile),
    [profile]
  );

  const email = typeof profile?.email === "string" ? profile.email.trim() : "";
  // Wallet-only contacts carry a synthetic placeholder email - treat them as
  // having no email channel (channel-aware reachability, wallet-first).
  const hasEmailChannel = email.length > 0 && !isSyntheticWalletEmail(email);
  const name = useMemo(
    () =>
      deriveDisplayName({
        name: profile?.name,
        fullName: profile?.fullName,
        email,
        wallet: walletFull,
        walletAddress: walletFull,
      }),
    [email, profile?.name, profile?.fullName, walletFull]
  );

  const intelligenceSegments = useMemo(
    () => deriveIntelligenceSegments(profile),
    [profile]
  );
  const profileAttributes = useMemo(
    () => deriveProfileAttributes(profile),
    [profile]
  );
  const emailStats = useMemo(
    () => deriveEmailStats(profile, emailItems),
    [profile, emailItems]
  );
  const onchainSummary = useMemo(
    () => deriveOnchainSummary(profile, dappStats, transactionItems),
    [profile, dappStats, transactionItems]
  );

  return {
    id,
    hasId: id.length > 0,
    queries,
    profile,
    activeTab,
    setActiveTab,
    tags,
    walletFull,
    wallet,
    chain: extractChain(profile, walletFull),
    email,
    hasEmailChannel,
    name,
    status: typeof profile?.status === "string" ? profile.status : "",
    intelligenceSegments,
    profileAttributes,
    emailStats,
    onchainSummary,
  };
}
