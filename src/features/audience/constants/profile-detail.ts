/** `?include=` list for the profile detail request. */
export const PROFILE_DETAIL_INCLUDE =
  "tags,attributes,wallets,health,lastAction";

export const PROFILE_CONTRACT_ACTIVITY_LIMIT = 10;
export const PROFILE_EMAILS_LIMIT = 50;
export const PROFILE_TRANSACTIONS_LIMIT = 25;
export const PROFILE_ACTIVITY_LIMIT = 50;

export const PROFILE_DETAIL_TABS = [
  "activity",
  "attributes",
  "emails",
  "transactions",
] as const;

export type ProfileDetailTab = (typeof PROFILE_DETAIL_TABS)[number];

export const PROFILE_DETAIL_TAB_LABELS: Record<ProfileDetailTab, string> = {
  activity: "Activity Timeline",
  attributes: "Attributes",
  emails: "Email History",
  transactions: "Transactions",
};

export const NO_EMAIL_CHANNEL_HINT =
  "This contact has no email channel - reach them with an in-app push instead.";

/** Stable fallback so a loading tag list doesn't change identity per render. */
export const NO_TAGS: string[] = [];
