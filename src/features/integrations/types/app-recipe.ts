import type { ConnectRecipe, RecipeStatus } from "./connect-recipe";

/**
 * One card in the Apps tab: the shared connect recipe plus what only the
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
