import { COMMERCE_RECIPES } from "./commerce-recipes";
import { LEAD_CAPTURE_RECIPES } from "./lead-capture-recipes";
import type {
  AppGroup,
  AppGroupMeta,
  AppRecipe,
} from "@/integrations/types/app-recipe";
import type { RecipeCategory } from "@/integrations/types/connect-recipe";

/**
 * Apps that work alongside OnchainSuite rather than feeding it contacts in
 * bulk: alerts out to Slack, designs in from Canva and Figma, leads in from
 * ad forms. Listed in the Sources directory. Static data, safe to import
 * anywhere. Live ones connect today; coming-soon ones are honest cards with
 * no connect button.
 */

export const APP_CATEGORY_LABEL: Record<RecipeCategory, string> = {
  "lead-capture": "Lead capture",
  notifications: "Notifications",
  content: "Content",
  commerce: "Commerce",
  crm: "CRM",
  automation: "Automation",
  migrate: "Migrate from",
  identity: "Identity",
  analytics: "Analytics",
};

/**
 * Where apps sit in the Sources directory (2026-12-15, the Apps tab folded
 * into Sources): ad forms and sign-ups bring contacts in, and so do stores
 * and CRMs, so both are real source categories; Slack, Canva and Figma work
 * beside OnchainSuite and share one group after the source kinds.
 */
export const APP_GROUPS: readonly AppGroupMeta[] = [
  { id: "lead-capture", label: "Lead capture" },
  { id: "commerce-crm", label: "Commerce and CRM" },
  { id: "apps", label: "Apps" },
];

const LIVE: AppRecipe[] = [
  {
    id: "slack",
    name: "Slack",
    status: "live",
    domain: "slack.com",
    category: "notifications",
    mode: "oauth",
    gives:
      "Posts alerts to the Slack channels you pick, one channel per topic.",
    whatWeRead: ["Your channel names, so you can pick where each alert goes."],
    whatWeWrite: ["Alert messages, only in the channels you pick."],
    whoShouldConnect:
      "Anyone allowed to add apps to your Slack workspace. Some workspaces need an admin to approve it.",
    steps: [
      "Connect Slack and approve the app.",
      "Pick a channel for each alert you want.",
      "Send a test to check it arrives.",
    ],
    supportsSetup: false,
    docsUrl:
      "https://slack.com/help/articles/222386767-Manage-app-approval-for-your-workspace",
  },
  {
    id: "canva",
    name: "Canva",
    status: "live",
    domain: "canva.com",
    category: "content",
    mode: "oauth",
    gives:
      "Drops a Canva design into an email as an image, from inside the editor.",
    whatWeRead: ["Your design titles and thumbnails, to pick from."],
    whatWeWrite: ["Nothing in Canva. The design you pick becomes an image."],
    whoShouldConnect:
      "Anyone with a Canva account that holds the designs you want to use.",
    steps: [
      "Connect Canva.",
      "In the email editor, choose Import from Canva.",
      "Pick a design and it lands as an image.",
    ],
    supportsSetup: false,
    docsUrl: "https://www.canva.com/help/",
  },
  {
    id: "figma",
    name: "Figma",
    status: "live",
    domain: "figma.com",
    category: "content",
    mode: "oauth",
    gives:
      "Turns a Figma frame into an email image: paste the file link, pick the frame.",
    whatWeRead: ["Page and frame names in the files you paste a link to."],
    whatWeWrite: ["Nothing in Figma. The frame you pick becomes an image."],
    whoShouldConnect: "Anyone who can view the Figma files you want to use.",
    steps: [
      "Connect Figma.",
      "In the email editor, choose Import from Figma and paste a file link.",
      "Pick a frame and a scale, and it lands as an image.",
    ],
    supportsSetup: false,
    docsUrl: "https://help.figma.com/",
  },
  {
    id: "google-lead-ads",
    name: "Google Lead Ads",
    status: "live",
    domain: "ads.google.com",
    category: "lead-capture",
    mode: "inbound-url",
    gives:
      "Every lead from a Google Ads lead form arrives as a contact, on the list you choose.",
    whatWeRead: [
      "The answers each lead gives on your form, sent by Google as they come in.",
    ],
    whatWeWrite: ["Nothing in Google Ads."],
    whoShouldConnect:
      "Anyone who can edit lead form assets in your Google Ads account.",
    steps: [
      "In Google Ads, open Assets and edit your lead form.",
      "Under Lead delivery option, choose Webhook.",
      "Paste the webhook URL and key from here.",
      "Click Send test data.",
    ],
    supportsSetup: false,
    docsUrl: "https://support.google.com/google-ads/answer/9423234",
  },
];

/* Every app here is live: WordPress and Acuity Scheduling, the last "Soon"
 * cards, went live on 2026-12-15 (see ./lead-capture-recipes.ts). A future
 * coming-soon card is a recipe with `status: "coming-soon"`, no steps and an
 * empty read/write list; the connect dialog then offers "Ask for" instead. */

export const APP_RECIPES: readonly AppRecipe[] = [
  ...LIVE,
  ...COMMERCE_RECIPES,
  ...LEAD_CAPTURE_RECIPES,
];

const BY_ID = new Map(APP_RECIPES.map((r) => [r.id, r]));

export const appRecipeFor = (id: string): AppRecipe | null =>
  BY_ID.get(id) ?? null;

/** Only a live app has a connect button. */
export const isConnectable = (r: AppRecipe): boolean => r.status === "live";

/** The Sources group an app is listed under. */
export function appGroupOf(r: AppRecipe): AppGroup {
  if (r.category === "lead-capture") return "lead-capture";
  if (r.category === "commerce" || r.category === "crm") return "commerce-crm";
  return "apps";
}

export const appsInGroup = (g: AppGroup): AppRecipe[] =>
  APP_RECIPES.filter((r) => appGroupOf(r) === g);

/** Match on name, what it gives and its category, as Sources search does.
 *  Empty query returns every app. */
export function searchApps(q: string): AppRecipe[] {
  const t = q.trim().toLowerCase();
  if (!t) return [...APP_RECIPES];
  return APP_RECIPES.filter((r) =>
    [r.name, r.gives, APP_CATEGORY_LABEL[r.category]].some((v) =>
      v.toLowerCase().includes(t)
    )
  );
}
