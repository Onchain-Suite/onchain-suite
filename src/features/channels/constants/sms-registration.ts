import type { SmsA2pSubmission } from "@/integrations";

type Option = readonly [value: string, label: string];

const pairs = (values: readonly string[]): readonly Option[] =>
  values.map((v) => [v, v] as const);

export const BUSINESS_TYPE_OPTIONS = pairs([
  "Corporation",
  "Limited Liability Corporation",
  "Partnership",
  "Non-profit Corporation",
  "Co-operative",
  "Sole Proprietorship",
]);

export const INDUSTRY_OPTIONS = [
  ["FINTECH", "Fintech"],
  ["TECHNOLOGY", "Technology"],
  ["FINANCIAL", "Financial services"],
  ["ONLINE", "Online"],
  ["MEDIA", "Media"],
  ["PROFESSIONAL_SERVICES", "Professional services"],
  ["RETAIL", "Retail"],
] as const;

export const ID_TYPE_OPTIONS = pairs([
  "EIN",
  "DUNS",
  "VAT",
  "CN",
  "RN",
  "Other",
]);

export const COMPANY_TYPE_OPTIONS = [
  ["private", "Private"],
  ["public", "Public (listed)"],
  ["non-profit", "Non-profit"],
  ["government", "Government"],
] as const;

export const JOB_POSITION_OPTIONS = pairs([
  "CEO",
  "CFO",
  "Director",
  "GM",
  "VP",
  "General Counsel",
  "Other",
]);

export const REGION_OPTIONS = [
  ["USA_AND_CANADA", "USA & Canada"],
  ["EUROPE", "Europe"],
  ["AFRICA", "Africa"],
  ["ASIA", "Asia"],
  ["LATIN_AMERICA", "Latin America"],
] as const;

/** Stages where submitting again replaces the attempt. */
export const RESTARTABLE_STAGES: ReadonlySet<string> = new Set([
  "START_FAILED",
  "PROFILES_REJECTED",
  "BRAND_FAILED",
  "CAMPAIGN_FAILED",
]);

/** Most sample messages a campaign may carry. */
export const MAX_SAMPLES = 5;

export const EMPTY_SUBMISSION: SmsA2pSubmission = {
  email: "",
  brandType: "LOW_VOLUME_STANDARD",
  business: {
    name: "",
    type: "Corporation",
    industry: "FINTECH",
    idType: "EIN",
    idNumber: "",
    regions: ["USA_AND_CANADA"],
    websiteUrl: "",
    companyType: "private",
  },
  representative: {
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    title: "",
    jobPosition: "CEO",
  },
  address: { street: "", city: "", region: "", postalCode: "", country: "US" },
  campaign: {
    description: "",
    messageFlow: "",
    samples: ["", ""],
    hasEmbeddedLinks: false,
    hasEmbeddedPhone: false,
  },
};
