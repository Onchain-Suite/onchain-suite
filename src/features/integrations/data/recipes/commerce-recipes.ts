import type { AppRecipe } from "@/integrations/types/app-recipe";

/**
 * Stores and CRMs that bring customers in, live since 2026-12-15 (backend
 * `integrations/commerce` and the Zoho migrate source). They sit in Sources
 * under "Commerce and CRM". Static data, safe to import anywhere.
 *
 * Zoho CRM keeps the card id `zoho-crm`; its dialog is the Migrate flow for
 * the backend connector `zoho`.
 */
export const COMMERCE_RECIPES: readonly AppRecipe[] = [
  {
    id: "shopify",
    name: "Shopify",
    status: "live",
    domain: "shopify.com",
    category: "commerce",
    mode: "oauth",
    gives: "Customers and orders from your store, kept current as they change.",
    whatWeRead: [
      "Customers, their email marketing consent and orders.",
      "New customers and orders as they happen, by webhook.",
    ],
    whatWeWrite: ["Nothing in your store."],
    whoShouldConnect: "The store owner, or staff who can install apps.",
    supportsSetup: false,
    docsUrl: "https://help.shopify.com/en/manual/apps/app-types/custom-apps",
  },
  {
    id: "woocommerce",
    name: "WooCommerce",
    status: "live",
    domain: "woocommerce.com",
    category: "commerce",
    mode: "oauth",
    fallbackMode: "guided-key",
    gives:
      "Customers and orders from your WooCommerce store, kept current as they change.",
    whatWeRead: [
      "Customers and orders.",
      "New ones as they happen, by webhook.",
    ],
    whatWeWrite: [
      "Our webhooks on the store, so new customers and orders reach us. Nothing else.",
    ],
    whoShouldConnect: "A WordPress administrator on the store.",
    supportsSetup: false,
    docsUrl: "https://woocommerce.com/document/woocommerce-rest-api/#section-2",
  },
  {
    id: "zoho-crm",
    name: "Zoho CRM",
    status: "live",
    domain: "zoho.com",
    category: "crm",
    mode: "oauth",
    gives: "Contacts and leads from Zoho CRM, with their email opt-out.",
    // The Migrate body says what comes across; no second fact list here.
    whatWeRead: [],
    whatWeWrite: [],
    whoShouldConnect: "",
    supportsSetup: true,
  },
];
