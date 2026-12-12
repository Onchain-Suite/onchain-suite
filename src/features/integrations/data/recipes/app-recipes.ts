import type { AppRecipe } from "@/integrations/types/app-recipe";
import type { RecipeCategory } from "@/integrations/types/connect-recipe";

/**
 * Apps that work alongside OnchainSuite rather than feeding it contacts in
 * bulk: alerts out to Slack, designs in from Canva and Figma, leads in from
 * ad forms. Static data, safe to import anywhere. Live ones connect today;
 * coming-soon ones are honest cards with no connect button.
 */

export const APP_CATEGORY_LABEL: Record<RecipeCategory, string> = {
  "lead-capture": "Lead capture",
  notifications: "Notifications",
  content: "Content",
  commerce: "Commerce",
  automation: "Automation",
  migrate: "Migrate from",
  identity: "Identity",
  analytics: "Analytics",
};

/** Rail and grid order. */
export const APP_CATEGORIES: readonly RecipeCategory[] = [
  "notifications",
  "content",
  "lead-capture",
  "commerce",
  "automation",
  "migrate",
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

/** A coming-soon card: no connect, honest about why. */
const soon = (
  id: string,
  name: string,
  category: RecipeCategory,
  domain: string,
  gives: string
): AppRecipe => ({
  id,
  name,
  status: "coming-soon",
  domain,
  category,
  mode: "oauth",
  gives,
  whatWeRead: [],
  whatWeWrite: [],
  whoShouldConnect: "",
  supportsSetup: false,
});

const COMING_SOON: AppRecipe[] = [
  soon(
    "meta-lead-ads",
    "Meta Lead Ads",
    "lead-capture",
    "facebook.com",
    "Leads from Facebook and Instagram lead forms, as contacts."
  ),
  soon(
    "wordpress",
    "WordPress",
    "lead-capture",
    "wordpress.org",
    "Sign-ups from your WordPress site, as contacts."
  ),
  soon(
    "calendly",
    "Calendly",
    "lead-capture",
    "calendly.com",
    "Everyone who books a meeting, as a contact."
  ),
  soon(
    "acuity",
    "Acuity Scheduling",
    "lead-capture",
    "acuityscheduling.com",
    "Everyone who books an appointment, as a contact."
  ),
  soon(
    "shopify",
    "Shopify",
    "commerce",
    "shopify.com",
    "Customers and orders from your store."
  ),
  soon(
    "woocommerce",
    "WooCommerce",
    "commerce",
    "woocommerce.com",
    "Customers and orders from your WooCommerce store."
  ),
  soon(
    "zapier",
    "Zapier",
    "automation",
    "zapier.com",
    "Send and receive events through your Zaps."
  ),
  soon(
    "make",
    "Make",
    "automation",
    "make.com",
    "Send and receive events through your Make scenarios."
  ),
  soon(
    "n8n",
    "n8n",
    "automation",
    "n8n.io",
    "Send and receive events through your n8n workflows."
  ),
  soon(
    "mcp",
    "MCP",
    "automation",
    "modelcontextprotocol.io",
    "Let AI assistants read and act on your workspace."
  ),
  soon(
    "zoho-crm",
    "Zoho CRM",
    "migrate",
    "zoho.com",
    "Contacts and leads from Zoho CRM."
  ),
];

export const APP_RECIPES: readonly AppRecipe[] = [...LIVE, ...COMING_SOON];

const BY_ID = new Map(APP_RECIPES.map((r) => [r.id, r]));

export const appRecipeFor = (id: string): AppRecipe | null =>
  BY_ID.get(id) ?? null;

/** Only a live app has a connect button. */
export const isConnectable = (r: AppRecipe): boolean => r.status === "live";

export const appsInCategory = (c: RecipeCategory): AppRecipe[] =>
  APP_RECIPES.filter((r) => r.category === c);
