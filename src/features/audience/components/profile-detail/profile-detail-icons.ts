import {
  AlertCircleIcon,
  ArrowDataTransferHorizontalIcon,
  ArrowLeft01Icon,
  ArrowUpRight03Icon,
  Cancel01Icon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  Copy01Icon,
  CubeIcon as CubeGlyph,
  CursorPointer01Icon,
  Mail01Icon,
  PlusSignIcon,
  SentIcon,
  Tag01Icon,
  ViewIcon,
} from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

import type { ActivityIconKind } from "@/audience/utils/profile-detail-format";

export const ArrowLeftIcon = hugeicon(ArrowLeft01Icon, "ArrowLeftIcon");
export const ArrowsRightLeftIcon = hugeicon(
  ArrowDataTransferHorizontalIcon,
  "ArrowsRightLeftIcon"
);
export const ArrowTopRightOnSquareIcon = hugeicon(
  ArrowUpRight03Icon,
  "ArrowTopRightOnSquareIcon"
);
export const CheckCircleIcon = hugeicon(
  CheckmarkCircle02Icon,
  "CheckCircleIcon"
);
export const ClipboardDocumentIcon = hugeicon(
  Copy01Icon,
  "ClipboardDocumentIcon"
);
export const ClockIcon = hugeicon(Clock01Icon, "ClockIcon");
export const CubeIcon = hugeicon(CubeGlyph, "CubeIcon");
export const CursorArrowRaysIcon = hugeicon(
  CursorPointer01Icon,
  "CursorArrowRaysIcon"
);
export const EnvelopeIcon = hugeicon(Mail01Icon, "EnvelopeIcon");
export const ExclamationCircleIcon = hugeicon(
  AlertCircleIcon,
  "ExclamationCircleIcon"
);
export const EyeIcon = hugeicon(ViewIcon, "EyeIcon");
export const PaperAirplaneIcon = hugeicon(SentIcon, "PaperAirplaneIcon");
export const PlusIcon = hugeicon(PlusSignIcon, "PlusIcon");
export const TagIcon = hugeicon(Tag01Icon, "TagIcon");
export const XMarkIcon = hugeicon(Cancel01Icon, "XMarkIcon");

export const ACTIVITY_ICONS: Record<ActivityIconKind, typeof EyeIcon> = {
  open: EyeIcon,
  click: CursorArrowRaysIcon,
  chain: CubeIcon,
  tag: TagIcon,
  profile: CheckCircleIcon,
  other: ArrowsRightLeftIcon,
};
