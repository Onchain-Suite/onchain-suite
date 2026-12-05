import {
  Alert02Icon,
  ArrowDataTransferHorizontalIcon,
  BeakerIcon as BeakerGlyph,
  ChartDecreaseIcon,
  ChartIncreaseIcon,
  ChartLineData01Icon,
  ClipboardListIcon,
  Clock01Icon,
  CursorPointer01Icon,
  DocumentValidationIcon,
  FavouriteIcon,
  FlashIcon,
  GiftIcon as GiftGlyph,
  Globe02Icon,
  JusticeScale01Icon,
  Mail01Icon,
  MailOpen01Icon,
  Megaphone01Icon,
  Money01Icon,
  SentIcon,
  ShieldCheckIcon as ShieldCheckGlyph,
  ShoppingBag01Icon,
  SmartPhone01Icon,
  SparklesIcon as SparklesGlyph,
  Tag01Icon,
  TaskDaily01Icon,
  UnfoldMoreIcon,
  UserGroupIcon as UserGroupGlyph,
} from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

const ArrowsRightLeftIcon = hugeicon(
  ArrowDataTransferHorizontalIcon,
  "ArrowsRightLeftIcon"
);
const ArrowsUpDownIcon = hugeicon(UnfoldMoreIcon, "ArrowsUpDownIcon");
const ArrowTrendingDownIcon = hugeicon(
  ChartDecreaseIcon,
  "ArrowTrendingDownIcon"
);
const ArrowTrendingUpIcon = hugeicon(ChartIncreaseIcon, "ArrowTrendingUpIcon");
const BanknotesIcon = hugeicon(Money01Icon, "BanknotesIcon");
const BeakerIcon = hugeicon(BeakerGlyph, "BeakerIcon");
const BoltIcon = hugeicon(FlashIcon, "BoltIcon");
const ChartBarIcon = hugeicon(ChartLineData01Icon, "ChartBarIcon");
const ClipboardDocumentListIcon = hugeicon(
  ClipboardListIcon,
  "ClipboardDocumentListIcon"
);
const ClockIcon = hugeicon(Clock01Icon, "ClockIcon");
const CursorArrowRaysIcon = hugeicon(
  CursorPointer01Icon,
  "CursorArrowRaysIcon"
);
const DevicePhoneMobileIcon = hugeicon(
  SmartPhone01Icon,
  "DevicePhoneMobileIcon"
);
const DocumentCheckIcon = hugeicon(DocumentValidationIcon, "DocumentCheckIcon");
const EnvelopeIcon = hugeicon(Mail01Icon, "EnvelopeIcon");
const EnvelopeOpenIcon = hugeicon(MailOpen01Icon, "EnvelopeOpenIcon");
const ExclamationTriangleIcon = hugeicon(
  Alert02Icon,
  "ExclamationTriangleIcon"
);
const GiftIcon = hugeicon(GiftGlyph, "GiftIcon");
const GlobeAltIcon = hugeicon(Globe02Icon, "GlobeAltIcon");
const HeartIcon = hugeicon(FavouriteIcon, "HeartIcon");
const MegaphoneIcon = hugeicon(Megaphone01Icon, "MegaphoneIcon");
const PaperAirplaneIcon = hugeicon(SentIcon, "PaperAirplaneIcon");
const QueueListIcon = hugeicon(TaskDaily01Icon, "QueueListIcon");
const ScaleIcon = hugeicon(JusticeScale01Icon, "ScaleIcon");
const ShieldCheckIcon = hugeicon(ShieldCheckGlyph, "ShieldCheckIcon");
const ShoppingBagIcon = hugeicon(ShoppingBag01Icon, "ShoppingBagIcon");
const SparklesIcon = hugeicon(SparklesGlyph, "SparklesIcon");
const TagIcon = hugeicon(Tag01Icon, "TagIcon");
const UserGroupIcon = hugeicon(UserGroupGlyph, "UserGroupIcon");
/**
 * Icon maps for the automation builder: a distinct glyph per trigger/action
 * `type` (the backend catalogs otherwise ship one generic icon) and per recipe
 * `iconKey`. Per-icon named imports keep these tree-shaken (CLAUDE.md 5).
 * Extracted from create-automations.tsx (CLAUDE.md 15.5).
 */

/** Recipe card icons, keyed by `AutomationRecipe.iconKey` (recipes.ts is JSX-free). */
export const RECIPE_ICONS: Record<
  string,
  React.ComponentType<React.SVGProps<SVGSVGElement>>
> = {
  sparkles: SparklesIcon,
  heart: HeartIcon,
  shield: ShieldCheckIcon,
  gift: GiftIcon,
  bag: ShoppingBagIcon,
  scale: ScaleIcon,
};

/** Distinct, compact icon per trigger/action type for the node library and
 *  insert menus (the backend catalogs otherwise ship one generic glyph). */
const LIBRARY_ICONS: Record<string, typeof BoltIcon> = {
  onchain_event: BoltIcon,
  on_chain_event: BoltIcon,
  holder_acquired: SparklesIcon,
  swap_completed: ArrowsRightLeftIcon,
  liquidity_added: BeakerIcon,
  governance_activity: ScaleIcon,
  liquidation_detected: ExclamationTriangleIcon,
  borrow_opened: BanknotesIcon,
  exchange_outflow: ArrowTrendingDownIcon,
  capital_withdrawn: ArrowTrendingDownIcon,
  approval_intent: DocumentCheckIcon,
  staked: BanknotesIcon,
  unstaked: ArrowTrendingDownIcon,
  loan_repaid: BanknotesIcon,
  rewards_claimed: GiftIcon,
  position_opened: ArrowTrendingUpIcon,
  position_closed: ArrowTrendingDownIcon,
  nft_sold: ShoppingBagIcon,
  nft_listed: TagIcon,
  bridged: ArrowsRightLeftIcon,
  large_transfer: BanknotesIcon,
  supply_change: BeakerIcon,
  delegated: UserGroupIcon,
  attestation: ShieldCheckIcon,
  segment_entered: UserGroupIcon,
  segment_exited: UserGroupIcon,
  list_joined: QueueListIcon,
  form_submitted: ClipboardDocumentListIcon,
  email_opened: EnvelopeOpenIcon,
  email_clicked: CursorArrowRaysIcon,
  tag_added: TagIcon,
  campaign_completed: MegaphoneIcon,
  health_threshold: ChartBarIcon,
  field_changed: ArrowTrendingUpIcon,
  defi_health_factor: HeartIcon,
  send_email: EnvelopeIcon,
  email: EnvelopeIcon,
  send_inapp: DevicePhoneMobileIcon,
  inapp: DevicePhoneMobileIcon,
  send_telegram: PaperAirplaneIcon,
  telegram: PaperAirplaneIcon,
  wait: ClockIcon,
  branch: ArrowsUpDownIcon,
  add_tag: TagIcon,
  remove_tag: TagIcon,
  add_to_list: QueueListIcon,
  remove_from_list: QueueListIcon,
  webhook: GlobeAltIcon,
  dispatch_campaign: MegaphoneIcon,
};

export interface LibraryIconProps {
  type: string;
  className?: string;
}

export function LibraryIcon({
  type,
  className = "h-3.5 w-3.5",
}: LibraryIconProps) {
  const Icon = LIBRARY_ICONS[type] ?? BoltIcon;
  return <Icon aria-hidden="true" className={className} />;
}
