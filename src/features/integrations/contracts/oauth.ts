/**
 * OAuth connect for the migration tools that connect by consent, per
 * docs/backend.md (2026-12-12). Types only.
 */

/** The connectors the backend can run an OAuth flow for. HubSpot, Salesforce
 *  and Intercom connect only this way; Mailchimp, Klaviyo, Kit, Attio and
 *  beehiiv fall back to a pasted key while the server has no OAuth app for
 *  them. Slack, Canva and Figma (apps, not migrations) also connect only this
 *  way (2026-12-12). Zoho CRM connects only this way, through its
 *  multi-region accounts server (2026-12-15). Meta Lead Ads (`meta_lead_ads`)
 *  and Calendly, the lead capture apps, connect only this way too
 *  (onchain-backend PR 1216, 2026-12-15). */
export type OauthConnector =
  | "hubspot"
  | "salesforce"
  | "intercom"
  | "mailchimp"
  | "klaviyo"
  | "kit"
  | "attio"
  | "beehiiv"
  | "zoho"
  | "slack"
  | "canva"
  | "figma"
  | "meta_lead_ads"
  | "calendly";

/** One provider in `GET /organization/integrations/oauth/status`. */
export interface OauthProviderStatus {
  connector: OauthConnector;
  /** False when this server has no OAuth app (client id and secret) for the
   *  provider yet: starting the flow would only come back `not_configured`. */
  available: boolean;
  /** The callback URL registered on the provider's OAuth app. For support,
   *  never shown to customers. */
  redirectUri: string;
}

/** `GET /organization/integrations/oauth/status` (any org member). An older
 *  server lists only hubspot, salesforce and intercom; a provider it leaves
 *  out reads as unknown. */
export interface OauthStatus {
  providers: OauthProviderStatus[];
}

/**
 * Query for `GET /organization/integrations/oauth/:connector/authorize`, a
 * full-page navigation that 302s to the provider. OWNER/ADMIN only: anyone
 * else gets a JSON 401/403 page, so the UI never offers it to them. `sandbox=1` is Salesforce
 * only: it signs in at test.salesforce.com instead of login.salesforce.com.
 */
export interface OauthAuthorizeOptions {
  sandbox?: boolean;
  /**
   * An app path to come back to instead of the Migrate tab (2026-12-12), such
   * as `/integrations?tab=sources` or the email editor. The backend only honours
   * allowlisted paths and appends the same `connected` / `error` /
   * `connector` params to it.
   */
  returnTo?: string;
}

/**
 * Where the backend sends the person back after the provider:
 * `/integrations?tab=migrate&connected=<connector>` on success, or
 * `&error=<code>&connector=<connector>` on failure. A provider can also send
 * its own error string (`access_denied` when the person cancels), so any other
 * code is possible and reads as a generic failure.
 */
export type OauthReturnErrorCode =
  | "not_configured"
  /** Tokens were saved but the connector's check read failed (2026-12-12). */
  | "verify_failed"
  /** The provider answered with some other error (2026-12-12). */
  | "provider_error"
  | "access_denied"
  | "invalid_state"
  | "missing_code"
  | "connect_failed";
