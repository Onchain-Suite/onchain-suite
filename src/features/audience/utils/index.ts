// Pure audience helpers. Components (HealthBar) and hooks are not exported here.
export {
  formatAsOf,
  formatAttributeValue,
  formatUsd,
  isAddressLike,
} from "./attribute-format";
export type { ChainMeta } from "./chain-label";
export { extractChain, getChainMeta, resolveChainLabel } from "./chain-label";
export { chainLogoUrls } from "./chain-logos";
export type {
  DeriveDisplayNameParams,
  ExtractWalletFieldsResult,
  NormalizedTag,
} from "./contact-identity";
export {
  deriveDisplayName,
  extractWalletFields,
  isSyntheticWalletEmail,
  normalizeTags,
  shortenWallet,
} from "./contact-identity";
export { getHealthBarColor, getHealthColor } from "./health-color";
export { chainVisual, protocolVisual } from "./icon-visuals";
export type { OnchainFreshness } from "./onchain";
export { portfolioUsd, readOnchainFreshness } from "./onchain";
export type { ProfileChannels, ProfileReachResult } from "./profile-reach";
export { profileReach, readChannels } from "./profile-reach";
export type { SocialHandles } from "./social-handles";
export { extractSocialHandles } from "./social-handles";
export { hashHue, prettifyKey } from "./text";
export type { IconVisual } from "@/audience/types/icon-visual";
export { formatDate, formatDateTime, formatRelativeTime } from "@/lib/date";
