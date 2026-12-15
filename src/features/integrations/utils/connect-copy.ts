import type { AppRecipe } from "../types/app-recipe";
import type { ConnectorDef } from "../types/connectors";
import type { DataSource, Migration, SourceKind } from "../types/sources";

/* The connect dialogs' titles and lead sentences: one verb per job, so a
 * migration reads "to migrate" and Slack "to send alerts". Pure. */

/** A migration's dialog title. */
export function migrateTitle(m: Migration, hasImporter: boolean): string {
  if (m.category === "file") return "Import a CSV file";
  return hasImporter
    ? `Connect ${m.name} to migrate`
    : `Migrate from ${m.name}`;
}

/** The credential as it reads mid-sentence: "API key", "access token". */
export function credentialName(def: Pick<ConnectorDef, "fields">): string {
  const field =
    def.fields.find((f) => f.type === "secret" && f.required) ??
    def.fields.find((f) => f.type === "secret");
  if (!field) return "credentials";
  return field.label
    .split(" ")
    .map((w, i) => (i === 0 && w !== w.toUpperCase() ? w.toLowerCase() : w))
    .join(" ");
}

/** What happens when a migration connects, in one sentence. */
export function migrateSentence(
  name: string,
  def: Pick<ConnectorDef, "connect" | "fields">
): string {
  if (def.connect === "oauth") {
    return `You'll sign in at ${name} and approve read access, then we migrate your contacts over. We never write to ${name}, and you can disconnect at any time.`;
  }
  return `We'll use your ${credentialName(def)} to read your ${name} account and migrate it over. You can disconnect at any time.`;
}

const SOURCE_VERB: Record<SourceKind, string> = {
  "wallet-auth": "to sync your users",
  product: "to sync events",
  chain: "to sync on-chain activity",
  pipe: "to send in contacts",
  file: "to import",
};

/** A source's dialog title. Our own SDK is set up, not connected. */
export function sourceTitle(
  s: Pick<DataSource, "id" | "name" | "kind">,
  connectable: boolean
): string {
  if (s.id === "sdk") return `Set up ${s.name}`;
  if (s.id === "csv") return "Import a CSV file";
  if (!connectable) return `Connect ${s.name}`;
  return `Connect ${s.name} ${SOURCE_VERB[s.kind]}`;
}

const APP_VERB: Partial<Record<AppRecipe["category"], string>> = {
  "lead-capture": "to capture leads",
  notifications: "to send alerts",
  content: "to import designs",
  commerce: "to sync your store",
  crm: "to sync contacts",
};

/** An app's dialog title. A coming-soon app is only its name. */
export function appTitle(
  r: Pick<AppRecipe, "id" | "name" | "category">,
  connectable: boolean
): string {
  if (!connectable) return r.name;
  const verb = r.id === "slack" ? "to send alerts" : APP_VERB[r.category];
  return verb ? `Connect ${r.name} ${verb}` : `Connect ${r.name}`;
}
