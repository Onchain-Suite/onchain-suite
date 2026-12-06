import {
  CheckCircleIcon,
  ClockIcon,
  EnvelopeIcon,
  PhoneIcon,
  ShieldCheckIcon,
  UserIcon,
} from "./unauthorized-icons";

type IconComponent = typeof UserIcon;

export interface AuthStep {
  icon: IconComponent;
  title: string;
  description: string;
}

export interface ContactMethod {
  icon: IconComponent;
  title: string;
  description: string;
  action: string;
  color: string;
  bg: string;
}

export const AUTH_STEPS: AuthStep[] = [
  {
    icon: UserIcon,
    title: "Identity Verification",
    description: "Confirm your identity with our security team",
  },
  {
    icon: ShieldCheckIcon,
    title: "Permission Review",
    description: "We'll review your access requirements",
  },
  {
    icon: CheckCircleIcon,
    title: "Access Granted",
    description: "Get full access to authorized features",
  },
];

export const CONTACT_METHODS: ContactMethod[] = [
  {
    icon: EnvelopeIcon,
    title: "Email Support",
    description: "Get help via email",
    action: "support@onchain-suite.com",
    color: "text-data-1",
    bg: "bg-data-1/10 border-data-1/20",
  },
  {
    icon: PhoneIcon,
    title: "Phone Support",
    description: "Speak with our team",
    action: "+1 (555) 123-4567",
    color: "text-data-2",
    bg: "bg-data-2/10 border-data-2/20",
  },
  {
    icon: ClockIcon,
    title: "Live Chat",
    description: "Available 24/7",
    action: "Start Chat",
    color: "text-data-3",
    bg: "bg-data-3/10 border-data-3/20",
  },
];

export const SECURITY_FEATURES = [
  "Multi-factor authentication",
  "End-to-end encryption",
  "SOC 2 Type II compliant",
  "Regular security audits",
] as const;
