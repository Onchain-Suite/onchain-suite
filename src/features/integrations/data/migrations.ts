import type { Migration, MigrationCategory } from "../types/sources";

/** Category filter for the Migrate tab, in display order. */
export const MIGRATION_CATEGORIES: {
  id: MigrationCategory;
  label: string;
}[] = [
  { id: "email", label: "Email & newsletters" },
  { id: "lifecycle", label: "Lifecycle & messaging" },
  { id: "crm", label: "CRM" },
  { id: "web3", label: "Web3 publishing" },
  { id: "file", label: "Files" },
];

/** Said once for every migration, beside the list and again before one starts. */
export const MIGRATION_CONSENT =
  "Nothing is sent to anyone as part of a migration, and anyone unsubscribed where they came from stays unsubscribed here.";

/**
 * Tools people migrate off, with what comes across and what does not. Static
 * data; the ones with a backend importer are in ./connectors.ts.
 */
export const MIGRATIONS: Migration[] = [
  {
    id: "mailchimp",
    domain: "mailchimp.com",
    name: "Mailchimp",
    category: "email",
    brings: "Audiences, tags, and subscribe/unsubscribe status",
    leaves: "Campaign history stays in Mailchimp. Reports do not transfer",
  },
  {
    id: "klaviyo",
    domain: "klaviyo.com",
    name: "Klaviyo",
    category: "lifecycle",
    brings: "Profiles and their consent records",
    leaves: "Lists and segments are not read yet: rebuild them here",
  },
  {
    id: "customerio",
    domain: "customer.io",
    name: "Customer.io",
    category: "lifecycle",
    brings: "People, attributes and segment definitions",
    leaves: "Running campaigns have to be rebuilt as Loops",
  },
  {
    id: "braze",
    domain: "braze.com",
    name: "Braze",
    category: "lifecycle",
    brings: "Users, custom attributes and subscription groups",
  },
  {
    id: "iterable",
    domain: "iterable.com",
    name: "Iterable",
    category: "lifecycle",
    brings: "Users, lists and unsubscribe state",
  },
  {
    id: "hubspot",
    domain: "hubspot.com",
    name: "HubSpot",
    category: "crm",
    brings: "Contacts, lists and marketing email consent",
    leaves: "Deals, tickets and pipelines have no equivalent here",
  },
  {
    id: "intercom",
    domain: "intercom.com",
    name: "Intercom",
    category: "lifecycle",
    brings: "Contacts, tags and email subscription status",
    leaves: "Conversations stay in Intercom",
  },
  {
    id: "convertkit",
    domain: "kit.com",
    name: "Kit (ConvertKit)",
    category: "email",
    brings: "Subscribers, custom fields and tags",
    leaves: "Sequences have to be rebuilt as Loops",
  },
  {
    id: "beehiiv",
    domain: "beehiiv.com",
    name: "beehiiv",
    category: "email",
    brings: "Subscribers and their subscription status",
  },
  {
    id: "substack",
    domain: "substack.com",
    name: "Substack",
    category: "email",
    brings: "The subscriber export, as a contact list",
    // Substack has no subscriber API. Its export is a ZIP, which the audience
    // import unpacks to the subscriber CSV inside (email_list.<pub>.csv).
    fileExport: {
      label: "Upload the ZIP Substack gives you",
      guide:
        "Substack has no subscriber API, so this comes from its export. In Substack, open Settings, then Exports, create a new export and download it. Upload the ZIP Substack gives you as it is: the subscriber list inside is found for you and matched with the Substack columns.",
      action: "Upload the Substack ZIP",
    },
  },
  // Mirror rebranded to Paragraph (mirror.xyz now redirects there), so the
  // two are one entry, still found by searching "mirror". The old "mirror"
  // entry had no importer, so nothing was ever saved against its id.
  {
    id: "paragraph",
    domain: "paragraph.com",
    name: "Paragraph",
    aka: ["Mirror", "mirror.xyz"],
    category: "web3",
    brings: "Subscribers and the wallets linked to them (formerly Mirror)",
  },
  {
    id: "emailoctopus",
    domain: "emailoctopus.com",
    name: "EmailOctopus",
    category: "email",
    brings: "Lists and subscribers, with their subscription status",
  },
  {
    id: "attio",
    domain: "attio.com",
    name: "Attio",
    category: "crm",
    brings: "People and companies, as contacts with attributes",
  },
  {
    id: "salesforce",
    domain: "salesforce.com",
    name: "Salesforce",
    category: "crm",
    brings: "Contacts, leads and campaign membership",
    leaves: "Opportunities and reports do not transfer",
  },
  {
    id: "zoho-crm",
    domain: "zoho.com",
    name: "Zoho CRM",
    category: "crm",
    brings:
      "Contacts, leads and custom views. Anyone with Email Opt Out ticked comes in suppressed, never mailed",
    leaves:
      "Deals, accounts and activities stay in Zoho. If your Zoho profile can't read the Email Opt Out field, contacts come in as not mailable and the run says so",
  },
  {
    id: "csv",
    name: "CSV file",
    category: "file",
    brings: "Any export with a wallet or email column, one row per contact",
  },
];
