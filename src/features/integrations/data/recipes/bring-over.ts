import type {
  BringOverOption,
  BringOverSoon,
  BringOverSpec,
} from "@/integrations/types/bring-over";

/**
 * What each Migrate source can bring across, by backend connector id. Only
 * what its setup adapter reads (onchain-backend `migrate-setup/sources/**`,
 * staging 2026-12-15): the collection kinds its discover returns, the
 * `supports.unsubscribed` flag, and a field map that its runs apply. A source
 * with a single collection kind (Braze and Customer.io segments, Iterable
 * lists, Salesforce's Contact object, Paragraph's one publication) has no
 * "where from" choice here: the wizard picks single collections after connect.
 *
 * `soon` lists what the tool holds and no importer reads, shown disabled with
 * a Soon badge so nobody expects it to arrive.
 */

const CONTACTS: BringOverOption = {
  id: "contacts",
  label: "Contacts",
  hint: "Everyone you choose, with their subscribe status. Always included.",
  target: { kind: "contacts" },
};

const FIELDS: BringOverOption = {
  id: "fields",
  label: "Custom fields",
  hint: "Mapped onto contact attributes in the next step.",
  target: { kind: "fields" },
};

const UNSUBSCRIBED: BringOverOption = {
  id: "unsubscribed",
  label: "Unsubscribed contacts",
  hint: "Brought in suppressed, never mailed.",
  target: { kind: "unsubscribed" },
};

const soon = (...labels: string[]): BringOverSoon[] =>
  labels.map((label) => ({
    id: label.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    label,
  }));

const SPECS: Readonly<Record<string, BringOverSpec>> = {
  mailchimp: {
    options: [
      CONTACTS,
      {
        id: "audiences",
        label: "Audiences",
        hint: "Everyone in each audience.",
        target: { kind: "collections", kinds: ["audience"] },
      },
      {
        id: "tags",
        label: "Tags",
        hint: "People with a tag, each tag as its own list.",
        target: { kind: "collections", kinds: ["tag"] },
      },
      {
        id: "segments",
        label: "Segments",
        hint: "People in a saved segment.",
        target: { kind: "collections", kinds: ["segment"] },
      },
      FIELDS,
      UNSUBSCRIBED,
    ],
    soon: soon("Campaigns and reports", "Automations", "Signup forms"),
  },
  klaviyo: {
    options: [
      CONTACTS,
      {
        id: "lists",
        label: "Lists",
        hint: "Profiles on each list.",
        target: { kind: "collections", kinds: ["list"] },
      },
      {
        id: "segments",
        label: "Segments",
        hint: "Profiles in each segment.",
        target: { kind: "collections", kinds: ["segment"] },
      },
      FIELDS,
      UNSUBSCRIBED,
    ],
    soon: soon("Flows", "Campaigns"),
  },
  kit: {
    options: [CONTACTS, FIELDS, UNSUBSCRIBED],
    soon: soon("Sequences", "Broadcasts"),
  },
  beehiiv: {
    options: [
      CONTACTS,
      {
        id: "publications",
        label: "Publications",
        hint: "Subscribers of each publication.",
        target: { kind: "collections", kinds: ["publication"] },
      },
      FIELDS,
      UNSUBSCRIBED,
    ],
    soon: soon("Posts"),
  },
  emailoctopus: {
    options: [
      CONTACTS,
      {
        id: "lists",
        label: "Lists",
        hint: "Contacts on each list.",
        target: { kind: "collections", kinds: ["list"] },
      },
      FIELDS,
    ],
    soon: soon("Campaigns", "Automations"),
  },
  paragraph: {
    options: [CONTACTS, FIELDS],
    soon: soon("Posts"),
  },
  attio: {
    options: [
      {
        id: "people",
        label: "People",
        hint: "Every person record.",
        target: { kind: "collections", ids: ["object:people"] },
      },
      {
        id: "lists",
        label: "Lists",
        hint: "People on each People list.",
        target: { kind: "collections", kinds: ["list"] },
      },
      FIELDS,
    ],
    soon: soon("Companies", "Deals"),
  },
  hubspot: {
    options: [
      CONTACTS,
      {
        id: "lists",
        label: "Lists",
        hint: "Contacts on each list.",
        target: { kind: "collections", kinds: ["list"] },
      },
      {
        id: "stages",
        label: "Lifecycle stages",
        hint: "Contacts at each stage.",
        target: { kind: "collections", kinds: ["stage"] },
      },
      FIELDS,
      UNSUBSCRIBED,
    ],
    soon: soon("Companies", "Deals"),
  },
  // Zoho: one collection per module (`module:Contacts`, `module:Leads`)
  // plus each module's custom views (`view:<Module>:<cvid>`).
  zoho: {
    options: [
      {
        id: "contacts",
        label: "Contacts",
        hint: "Everyone in the Contacts module.",
        target: { kind: "collections", ids: ["module:Contacts"] },
      },
      {
        id: "leads",
        label: "Leads",
        hint: "Everyone in the Leads module.",
        target: { kind: "collections", ids: ["module:Leads"] },
      },
      {
        id: "views",
        label: "Custom views",
        hint: "People in the views you pick next.",
        target: { kind: "collections", kinds: ["segment"] },
      },
      FIELDS,
      {
        ...UNSUBSCRIBED,
        hint: "People with Email Opt Out ticked, brought in suppressed.",
      },
    ],
    soon: soon("Deals", "Accounts"),
  },
  salesforce: {
    options: [CONTACTS, FIELDS, UNSUBSCRIBED],
    soon: soon("Leads", "Accounts"),
  },
  intercom: {
    options: [
      CONTACTS,
      {
        id: "segments",
        label: "Segments",
        hint: "Contacts in each segment.",
        target: { kind: "collections", kinds: ["segment"] },
      },
      {
        id: "tags",
        label: "Tags",
        hint: "Contacts with each tag.",
        target: { kind: "collections", kinds: ["tag"] },
      },
      FIELDS,
      UNSUBSCRIBED,
    ],
    soon: soon("Conversations"),
  },
  // The three export sources bring their own attributes: no field map.
  braze: { options: [CONTACTS], soon: soon("Campaigns", "Canvases") },
  customerio: { options: [CONTACTS], soon: soon("Campaigns") },
  iterable: { options: [CONTACTS], soon: soon("Campaigns", "Journeys") },
};

/** The picker for a backend connector id, or null when it has none. */
export const bringOverFor = (connector: string): BringOverSpec | null =>
  SPECS[connector] ?? null;
