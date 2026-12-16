/**
 * How to point each WordPress form plugin at the workspace's URL and key,
 * per onchain-backend API.md "WordPress plugin setup" (PR 1217,
 * 2026-12-15). Static data, safe to import anywhere.
 */

export type WordPressPluginId =
  | "wpforms"
  | "gravity-forms"
  | "contact-form-7"
  | "elementor"
  | "fluent-forms"
  | "formidable";

export interface WordPressPluginGuide {
  id: WordPressPluginId;
  name: string;
  /** What the plugin needs before it can post to a webhook. */
  requires: string;
  /** Where to go and what to paste, in order. */
  steps: readonly string[];
  /** Things that trip people up with this plugin. */
  caveats: readonly string[];
  /** Whether the plugin sends a form id; without one, add `?form=<name>`. */
  sendsFormId: boolean;
}

/** The header every plugin that can set headers sends the key in. */
export const WORDPRESS_KEY_HEADER = "X-OnchainSuite-Key";

export const WORDPRESS_PLUGINS: readonly WordPressPluginGuide[] = [
  {
    id: "wpforms",
    name: "WPForms",
    requires: "The Webhooks addon (WPForms Elite).",
    steps: [
      "Open the form, then Settings > Webhooks > Add New Webhook.",
      "Request URL: paste the URL from here, with ?form=<name> added. Method POST, Format JSON.",
      `Request Headers: add ${WORDPRESS_KEY_HEADER} with the key from here.`,
      "Request Body: map each field to a key named email, name, phone, wallet, newsletter and so on.",
      "Also add entry_id = {entry_id} and form_id = {form_id}, so a retry isn't saved twice and the form is named.",
    ],
    caveats: [
      'For a newsletter checkbox, turn on "Show Values" and set the choice value to yes.',
    ],
    sendsFormId: false,
  },
  {
    id: "gravity-forms",
    name: "Gravity Forms",
    requires: "The Webhooks add-on (Gravity Forms Elite).",
    steps: [
      "Open the form, then Settings > Webhooks > Add New.",
      "Request URL: paste the URL from here. Method POST, Format JSON.",
      `Request Headers: add ${WORDPRESS_KEY_HEADER} with the key from here.`,
      'Request Body: "All Fields". The entry id and form id are sent, so retries aren\'t saved twice and forms are named for you.',
    ],
    caveats: [
      '"All Fields" names fields by number, so a wallet field isn\'t recognised. To capture wallets, use "Select Fields" and add keys named wallet and email for those fields.',
    ],
    sendsFormId: true,
  },
  {
    id: "contact-form-7",
    name: "Contact Form 7",
    requires: 'The free "CF7 to Webhook" plugin.',
    steps: [
      'Open the form, then the Webhook tab, and tick "Send to Webhook".',
      "Webhook URL: paste the URL from here, with ?form=<name> added.",
      `Add the header ${WORDPRESS_KEY_HEADER}: <key>, with the key from here.`,
      "Keep the default body: fields go by tag name, like your-name and your-email.",
    ],
    caveats: [],
    sendsFormId: false,
  },
  {
    id: "elementor",
    name: "Elementor Pro",
    requires: "Elementor Pro's Form widget.",
    steps: [
      "Edit the form, then Actions After Submit > add Webhook.",
      "Webhook URL: paste the URL from here.",
      "Elementor can't set headers: add a Hidden field with ID key and the key from here as its default value.",
      "Turn on Advanced Data. It sends field ids, the form id and field types.",
    ],
    caveats: [
      'Advanced Data is required. Without it, fields are sent by label, so the hidden field\'s label must be exactly "key".',
      "The key is then visible in your page's HTML. The URL is what keeps the endpoint private, so never publish the URL.",
    ],
    sendsFormId: true,
  },
  {
    id: "fluent-forms",
    name: "Fluent Forms",
    requires: "Fluent Forms Pro.",
    steps: [
      "Open the form, then Settings & Integrations > Configure Integrations > WebHook > Add.",
      "Request URL: paste the URL from here. Method POST, Format JSON.",
      'Request Body: "All Data".',
      `Request Header: add ${WORDPRESS_KEY_HEADER} with the key from here.`,
    ],
    caveats: [],
    sendsFormId: true,
  },
  {
    id: "formidable",
    name: "Formidable",
    requires: "Formidable Business with the API add-on.",
    steps: [
      "Open the form, then Settings > Actions & Notifications > Send API Data.",
      "Notification URL: paste the URL from here. Format JSON.",
      "Put the key in the Basic Auth field. Formidable sends it as the user name, which we accept.",
      "In the data mapping, use keys like email, name, wallet and newsletter for your fields.",
    ],
    caveats: [
      "Formidable's default sends field ids. We keep those as details on the contact, but can't tell which one is the email or wallet.",
    ],
    sendsFormId: true,
  },
];

/** Advice that applies whatever the plugin. */
export const WORDPRESS_GENERAL_TIPS: readonly string[] = [
  "For a newsletter checkbox, make the ticked value yes (or 1). Option text like “Yes, send me news” isn't read as a tick.",
  "Add ?form=<name> to name a form whose plugin sends no form id (WPForms, Contact Form 7).",
  "Several sites on one URL? Add ?site=<name> to each site's URL, so form 3 on one site isn't mixed up with form 3 on another.",
];
