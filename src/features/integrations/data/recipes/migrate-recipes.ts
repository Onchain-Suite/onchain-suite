import type { ConnectRecipe } from "@/integrations/types/connect-recipe";

/**
 * How each Migrate source connects, and what its connect panel says. Keyed by
 * the backend connector id (`kit`, not the catalog's `convertkit`).
 *
 * Every deep link and permission here was checked against the vendor's own
 * docs on 2026-12-12. Where a vendor gives no stable in-app URL (Braze's
 * dashboard is per cluster, Attio's is per workspace) the link is the vendor's
 * own guide to that page instead. We only read: `whatWeWrite` is empty for
 * every migration.
 */
export const MIGRATE_RECIPES: readonly ConnectRecipe[] = [
  {
    id: "hubspot",
    name: "HubSpot",
    category: "migrate",
    mode: "oauth",
    whatWeRead: ["Contacts", "Lists"],
    whatWeWrite: [],
    whoShouldConnect:
      "A HubSpot Super Admin, or a user with App Marketplace access.",
    supportsSetup: true,
  },
  {
    id: "salesforce",
    name: "Salesforce",
    category: "migrate",
    mode: "oauth",
    // The backend reads the Contact object only (2026-12-12), not Leads.
    whatWeRead: ["Contacts"],
    whatWeWrite: [],
    whoShouldConnect:
      "A Salesforce admin. Your org needs API access: Enterprise, Unlimited, Performance or Developer edition, or Professional with the API add-on.",
    supportsSetup: true,
  },
  {
    id: "intercom",
    name: "Intercom",
    category: "migrate",
    mode: "oauth",
    whatWeRead: ["Contacts"],
    whatWeWrite: [],
    whoShouldConnect: "An Intercom workspace admin.",
    supportsSetup: true,
  },
  {
    id: "mailchimp",
    name: "Mailchimp",
    category: "migrate",
    mode: "oauth",
    fallbackMode: "guided-key",
    whatWeRead: ["Audiences", "Tags", "Subscribe and unsubscribe status"],
    whatWeWrite: [],
    whoShouldConnect:
      "A Mailchimp Manager or Admin. A key has the access of the user who made it.",
    keyPage: {
      url: "https://admin.mailchimp.com/account/api/",
      label: "Open Mailchimp API keys",
    },
    steps: [
      "In Mailchimp, open Profile → Extras → API keys.",
      "Click Create A Key, name it OnchainSuite and generate it.",
      "Copy the key now: Mailchimp shows it only once. Paste it below.",
    ],
    supportsSetup: true,
    docsUrl: "https://mailchimp.com/help/about-api-keys/",
  },
  {
    id: "klaviyo",
    name: "Klaviyo",
    category: "migrate",
    mode: "oauth",
    fallbackMode: "guided-key",
    whatWeRead: ["Profiles", "Consent records"],
    whatWeWrite: [],
    whoShouldConnect: "A Klaviyo user who can create private API keys.",
    keyPage: {
      url: "https://www.klaviyo.com/create-private-api-key",
      label: "Create a Klaviyo private key",
    },
    permissions: ["Read-Only Key (read access to every scope, no writes)"],
    steps: [
      "Open Settings → API keys and click Create Private API Key.",
      "Name it OnchainSuite and choose Read-Only Key.",
      "Copy the key (it starts with pk_) and paste it below.",
    ],
    supportsSetup: true,
    docsUrl: "https://help.klaviyo.com/hc/en-us/articles/7423954176283",
  },
  {
    id: "kit",
    name: "Kit",
    category: "migrate",
    mode: "oauth",
    fallbackMode: "guided-key",
    whatWeRead: ["Subscribers", "Tags"],
    whatWeWrite: [],
    whoShouldConnect: "The Kit account owner, or anyone with account settings.",
    keyPage: {
      url: "https://app.kit.com/account_settings/developer_settings",
      label: "Open Kit developer settings",
    },
    steps: [
      "On the Developer tab, click Add a new key and name it OnchainSuite.",
      "Copy the v4 key now: Kit shows it only once. Paste it below.",
    ],
    supportsSetup: true,
    docsUrl: "https://developers.kit.com/api-reference/authentication",
  },
  {
    id: "attio",
    name: "Attio",
    category: "migrate",
    mode: "oauth",
    fallbackMode: "guided-key",
    whatWeRead: ["People records", "Lists"],
    whatWeWrite: [],
    whoShouldConnect: "An Attio workspace admin.",
    keyPage: {
      url: "https://attio.com/help/apps/other-apps/generating-an-api-key",
      label: "Attio's guide to access tokens",
    },
    permissions: [
      "Records: Read (record_permission:read)",
      "Object configuration: Read (object_configuration:read)",
    ],
    steps: [
      "Open Workspace settings → Developers and click New access token.",
      "Name it OnchainSuite and set the scopes below to Read.",
      "Copy the token and paste it below.",
    ],
    supportsSetup: true,
    docsUrl: "https://docs.attio.com/rest-api/guides/authentication",
  },
  {
    id: "beehiiv",
    name: "beehiiv",
    category: "migrate",
    mode: "oauth",
    fallbackMode: "guided-key",
    whatWeRead: ["Subscribers", "Subscription status"],
    whatWeWrite: [],
    whoShouldConnect:
      "A beehiiv workspace Owner or Admin who has completed Stripe identity verification.",
    keyPage: {
      url: "https://app.beehiiv.com/settings/workspace/api",
      label: "Open beehiiv API settings",
    },
    steps: [
      "Under API Keys, click Create New API Key and name it OnchainSuite.",
      "Copy the key now: beehiiv shows it only once.",
      "Further down, under Publication ID, copy the ID of the publication to bring across.",
    ],
    supportsSetup: true,
    docsUrl:
      "https://www.beehiiv.com/support/article/13091918395799-how-to-access-your-publication-id-or-api-keys",
  },
  {
    id: "braze",
    name: "Braze",
    category: "migrate",
    mode: "guided-key",
    whatWeRead: ["Users in one segment", "Custom attributes"],
    whatWeWrite: [],
    whoShouldConnect: "A Braze user who can manage API keys.",
    keyPage: {
      url: "https://www.braze.com/docs/api/basics/#creating-rest-api-keys",
      label: "Braze's guide to REST API keys",
    },
    permissions: ["segments.list", "users.export.segment"],
    steps: [
      "In Braze, open Settings → APIs and Identifiers and click Create API Key.",
      "Name it OnchainSuite and tick only the permissions below.",
      "Copy the key and the REST endpoint shown on the same tab.",
      "Find the segment's ID under Audience → Segments, then paste all three below.",
    ],
    supportsSetup: true,
    docsUrl: "https://www.braze.com/docs/api/basics/",
  },
  {
    id: "customerio",
    name: "Customer.io",
    category: "migrate",
    mode: "guided-key",
    whatWeRead: ["People in one segment", "Attributes"],
    whatWeWrite: [],
    whoShouldConnect:
      "A Customer.io Account Admin, or a Member with the Manage API credentials permission.",
    keyPage: {
      url: "https://fly.customer.io/settings/api_credentials",
      label: "Open Customer.io API credentials",
    },
    permissions: [
      "Key type: Private API key (not Track site ID + key)",
      "Workspace: the one you're moving from",
    ],
    steps: [
      "Click Create API key and choose the workspace to bring across.",
      "Choose Private API key, leave Used in empty, and name it OnchainSuite.",
      "Copy the key now: Customer.io shows it only once. Paste it below with the segment's ID.",
    ],
    supportsSetup: true,
    docsUrl:
      "https://docs.customer.io/accounts-and-workspaces/managing-credentials/",
  },
  {
    id: "iterable",
    name: "Iterable",
    category: "migrate",
    mode: "guided-key",
    whatWeRead: ["Users", "Lists", "Unsubscribe state"],
    whatWeWrite: [],
    whoShouldConnect: "An Iterable project admin who can create API keys.",
    keyPage: {
      url: "https://app.iterable.com/settings/apiKeys",
      label: "Open Iterable API keys",
    },
    // A Read-only key reaches only a few GET routes, not the export we use.
    permissions: ["Type: Server-side (Iterable's read-only key can't export)"],
    steps: [
      "Open Integrations → API Keys and click New API key.",
      "Name it OnchainSuite and choose Server-side as the type.",
      "Copy the key now: afterwards Iterable shows only its last 8 characters.",
      "EU projects (app.eu.iterable.com) set the region to eu below.",
    ],
    supportsSetup: true,
    docsUrl:
      "https://support.iterable.com/hc/en-us/articles/360043464871-API-Keys",
  },
  {
    id: "emailoctopus",
    name: "EmailOctopus",
    category: "migrate",
    mode: "guided-key",
    whatWeRead: ["Lists", "Contacts and their status"],
    whatWeWrite: [],
    whoShouldConnect: "Anyone who can sign in to the EmailOctopus account.",
    keyPage: {
      url: "https://dashboard.emailoctopus.com/developer/api-keys",
      label: "Open EmailOctopus API keys",
    },
    steps: [
      "Click Add key at the bottom of the page and name it OnchainSuite.",
      "Copy the key now: EmailOctopus shows it only once. Paste it below.",
    ],
    supportsSetup: true,
    docsUrl:
      "https://help.emailoctopus.com/article/165-how-to-create-and-delete-api-keys",
  },
  {
    id: "paragraph",
    name: "Paragraph",
    category: "migrate",
    mode: "guided-key",
    whatWeRead: ["Subscribers", "Their wallets, where given"],
    whatWeWrite: [],
    whoShouldConnect: "The owner of the Paragraph publication.",
    keyPage: {
      url: "https://paragraph.com/settings/publication/#developer",
      label: "Open Paragraph developer settings",
    },
    steps: [
      "In your publication settings, open the Developer section.",
      "Generate an API key, copy it and paste it below.",
    ],
    supportsSetup: true,
  },
  {
    id: "zoho",
    name: "Zoho CRM",
    category: "migrate",
    mode: "oauth",
    // Contacts and Leads modules plus their custom views, with
    // Email_Opt_Out per person (backend 2026-12-15).
    whatWeRead: ["Contacts", "Leads", "Custom views", "Email opt-out"],
    whatWeWrite: [],
    whoShouldConnect:
      "A Zoho CRM user whose profile can read Contacts and Leads. Any Zoho region works.",
    supportsSetup: true,
  },
];

const BY_ID: ReadonlyMap<string, ConnectRecipe> = new Map(
  MIGRATE_RECIPES.map((r) => [r.id, r])
);

/** The recipe for a backend connector id, if one exists. */
export const migrateRecipeFor = (connector: string): ConnectRecipe | null =>
  BY_ID.get(connector) ?? null;
