export const publicRoutes = {
  HOME: "/",
} as const;

/**
 * The legal pages. They are marketing-site pages: on the app host the proxy
 * 308s them to the marketing origin (see @/lib/host-routing), so a relative
 * path works from both hosts.
 */
export const LEGAL_ROUTES = {
  TERMS: "/terms",
  PRIVACY: "/privacy",
} as const;

export const AUTH_ROUTES = {
  LOGIN: "/auth/signin",
  REGISTER: "/auth/signup",
  FORGOT_PASSWORD: "/auth/forgot-password",
  RESET_PASSWORD: "/auth/reset-password",
  VERIFY_ACCOUNT: "/verify-email",
  ONBOARDING: "/onboarding",
} as const;

export const PRIVATE_ROUTES = {
  DASHBOARD: "/dashboard",
  CAMPAIGNS: "/campaigns",
  NEW_CAMPAIGN: "/campaigns/new",
  CAMPAIGN: (id: string | number) => `/campaigns/${id}`,
  EDIT_CAMPAIGN: (id: string | number) => `/campaigns/${id}/edit`,
  INBOX: "/inbox",
  NEW_INBOX: "/inbox/new",
  INBOX_MESSAGES: (id: string | number) => `/inbox/${id}`,
  INBOX_MESSAGE: (id: string | number) => `/inbox/${id}/messages/${id}`,
  AUTOMATIONS: "/automations",
  NEW_AUTOMATION: "/automations/new",
  AUTOMATION: (id: string | number) => `/automations/${id}` as const,
  EDIT_AUTOMATION: (id: string | number) => `/automations/${id}/edit` as const,
  AUDIENCE: "/audience",
  FORMS: "/forms",
  SEGMENTS: "/audience/segments",
  NEW_SEGMENT: "/audience/segments/new",
  SEGMENT: (id: string | number) => `/audience/segments/${id}` as const,
  EDIT_SEGMENT: (id: string | number) =>
    `/audience/segments/${id}/edit` as const,
  COMMUNITY: "/community",
  INTELLIGENCE: "/intelligence",
  ANALYTICS: "/analytics",
  ADVANCED_ANALYTICS: "/intelligence/analytics/advanced",
  // Segments and Reports are tabs on /intelligence, not their own routes -
  // only /intelligence/segments/create and the /[id] detail pages exist. Deep
  // link the tab so breadcrumbs and cross-links don't 404.
  INTELLIGENCE_SEGMENTS: "/intelligence?tab=segments",
  INTELLIGENCE_SEGMENT: (id: string | number) =>
    `/intelligence/segments/${id}` as const,
  INTELLIGENCE_REPORTS: "/intelligence?tab=reports",
  INTEGRATIONS: "/integrations",
  TRANSACTIONAL: "/transactional",
  SETTINGS: "/settings",
  NOTIFICATIONS: "settings/notifications",
  BILLING: "settings/billing",
  PROFILE: "settings/profile",
  REWARDS: "settings/rewards",
} as const;
