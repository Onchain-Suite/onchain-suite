/** How an integration connects, and what its connect panel explains. */
export type ConnectMode = "oauth" | "guided-key" | "inbound-url" | "file";

export type RecipeCategory =
  | "migrate"
  | "lead-capture"
  | "notifications"
  | "content"
  | "commerce"
  | "crm"
  | "automation"
  | "identity"
  | "analytics";

export type RecipeStatus = "live" | "needs-keys" | "coming-soon";

export interface ConnectRecipe {
  /** Connector key, the same as the backend's. */
  id: string;
  name: string;
  category: RecipeCategory;
  mode: ConnectMode;
  /** Shown as "Or connect with a key" when the main mode is unavailable. */
  fallbackMode?: ConnectMode;
  whatWeRead: string[];
  whatWeWrite: string[];
  whoShouldConnect: string;
  /** Guided key: deep link to the exact page in the vendor app. */
  keyPage?: { url: string; label: string };
  /** Guided key: permissions to tick when creating the key. */
  permissions?: string[];
  /** Short numbered steps shown in the panel. */
  steps?: string[];
  /** Runs the setup wizard (choose, map, rules, schedule) after connecting. */
  supportsSetup: boolean;
  docsUrl?: string;
}
