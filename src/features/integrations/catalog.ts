// The integrations catalog entry, `@/integrations/catalog`: pure data and
// pure functions only (no hooks, no React, no services, no axios), so a
// server-rendered or marketing route can list and link to what the app offers
// without pulling app code into its bundle. The /support page reads it.
// Keep it that way: a file exported here must import only other data, types
// and pure utils. src/test/site-css-sources.test.ts fails if a website route
// reaches app-only modules through it.

export { IDENTITY_SOURCES } from "./data/identity-sources";
export { MIGRATIONS } from "./data/migrations";
export { PRODUCT_SOURCES } from "./data/product-sources";
export {
  APP_RECIPES,
  appRecipeFor,
  isConnectable,
} from "./data/recipes/app-recipes";
export { SOURCES } from "./data/sources";
export { VENDOR_LOGOS } from "./data/vendor-logos";
export type { AppRecipe } from "./types/app-recipe";
export type { DataSource, Migration, SourceKind } from "./types/sources";
export { readConnectDeepLink } from "./utils/connect-deep-link";
export {
  faviconSrc,
  markSrc,
  sourceForParam,
  sourceStatus,
} from "./utils/sources";
