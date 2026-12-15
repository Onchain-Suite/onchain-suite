import type { ConnectRecipe, RecipeStatus } from "./connect-recipe";

/**
 * One app card in the Sources directory: the shared connect recipe plus what only the
 * catalog needs. UI type, not a wire contract.
 */
export interface AppRecipe extends ConnectRecipe {
  /** Live connects today; coming soon is a card with no connect button. */
  status: RecipeStatus;
  /** What it does for you, in one line, for the card. */
  gives: string;
  /** The vendor's domain, which is where its icon comes from. */
  domain?: string;
}

/** The Sources directory group an app is listed under. */
export type AppGroup = "lead-capture" | "commerce-crm" | "apps";

export interface AppGroupMeta {
  id: AppGroup;
  label: string;
}
