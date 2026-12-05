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

import { hugeicon } from "@/shared/components/common/hugeicon";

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

export const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.05,
    },
  },
};

export const modalSlideUp = {
  initial: { opacity: 0, y: 40, scale: 0.95 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring", damping: 25, stiffness: 300 },
  },
  exit: { opacity: 0, y: 20, scale: 0.95, transition: { duration: 0.2 } },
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

export const senders = [
  {
    email: "hello@onchain.suite",
    name: "OnchainSuite",
    status: "verified",
    domain: "onchain.suite",
    dkim: true,
    spf: true,
  },
  {
    email: "support@onchain.suite",
    name: "Support Team",
    status: "verified",
    domain: "onchain.suite",
    dkim: true,
    spf: true,
  },
  {
    email: "noreply@onchain.suite",
    name: "No Reply",
    status: "pending",
    domain: "onchain.suite",
    dkim: false,
    spf: true,
  },
  {
    email: "alerts@crypto.co",
    name: "Crypto Alerts",
    status: "failed",
    domain: "crypto.co",
    dkim: false,
    spf: false,
  },
];

export const lists = [
  { name: "All Subscribers", count: 12847, created: "Jan 12, 2024" },
  { name: "Newsletter", count: 8234, created: "Feb 3, 2024" },
  { name: "Product Updates", count: 5621, created: "Mar 15, 2024" },
  { name: "Whale Alerts", count: 892, created: "Apr 22, 2024" },
];

export const teamMembers = [
  {
    name: "Jason Chen",
    email: "jason@onchain.suite",
    role: "Owner",
    avatar: "J",
    twoFA: true,
    lastActive: "Now",
  },
  {
    name: "Sarah Kim",
    email: "sarah@onchain.suite",
    role: "Admin",
    avatar: "S",
    twoFA: true,
    lastActive: "2h ago",
  },
  {
    name: "Mike Rodriguez",
    email: "mike@onchain.suite",
    role: "Editor",
    avatar: "M",
    twoFA: false,
    lastActive: "1d ago",
  },
  {
    name: "Emily Zhang",
    email: "emily@onchain.suite",
    role: "Viewer",
    avatar: "E",
    twoFA: true,
    lastActive: "3d ago",
  },
];

export const invoices = [
  {
    id: "INV-2024-012",
    date: "Dec 1, 2024",
    amount: "$299.00",
    status: "paid",
  },
  {
    id: "INV-2024-011",
    date: "Nov 1, 2024",
    amount: "$299.00",
    status: "paid",
  },
  {
    id: "INV-2024-010",
    date: "Oct 1, 2024",
    amount: "$299.00",
    status: "paid",
  },
  {
    id: "INV-2024-009",
    date: "Sep 1, 2024",
    amount: "$249.00",
    status: "paid",
  },
];
