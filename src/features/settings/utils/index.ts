import {
  Building03Icon,
  CreditCardIcon as CreditCardGlyph,
  DatabaseIcon,
  Download04Icon,
  File01Icon,
  GiftIcon as GiftGlyph,
  MailValidation01Icon,
  ShieldCheckIcon as ShieldCheckGlyph,
  UserIcon as UserGlyph,
  UserMultipleIcon,
} from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

const BuildingOffice2Icon = hugeicon(Building03Icon, "BuildingOffice2Icon");
const CreditCardIcon = hugeicon(CreditCardGlyph, "CreditCardIcon");
const DocumentTextIcon = hugeicon(File01Icon, "DocumentTextIcon");
const GiftIcon = hugeicon(GiftGlyph, "GiftIcon");
const ShieldCheckIcon = hugeicon(ShieldCheckGlyph, "ShieldCheckIcon");
const UserIcon = hugeicon(UserGlyph, "UserIcon");
const UsersIcon = hugeicon(UserMultipleIcon, "UsersIcon");

export const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
};

const SendingGlyph = hugeicon(MailValidation01Icon, "SendingGlyph");
const ExportGlyph = hugeicon(Download04Icon, "ExportGlyph");
const FieldsGlyph = hugeicon(DatabaseIcon, "FieldsGlyph");

export const tabs = [
  { id: "profile", label: "Profile", icon: UserIcon },
  { id: "account", label: "Account", icon: BuildingOffice2Icon },
  { id: "privacy", label: "Privacy & Identity", icon: ShieldCheckIcon },
  { id: "team", label: "Team & access", icon: UsersIcon },
  { id: "sending", label: "Sending approval", icon: SendingGlyph },
  { id: "exports", label: "Export requests", icon: ExportGlyph },
  { id: "fields", label: "Contact fields", icon: FieldsGlyph },
  { id: "audit", label: "Audit log", icon: DocumentTextIcon },
  { id: "billing", label: "Billing", icon: CreditCardIcon },
  { id: "rewards", label: "Rewards", icon: GiftIcon },
];
