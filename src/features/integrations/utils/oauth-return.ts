/* What the OAuth callback's redirect means, for a toast and the reopened
 * dialog. Pure: no React, no network. */

/** Where an app connected from Sources comes back to (the Apps tab folded
 *  into Sources on 2026-12-15; the backend accepts any `/integrations` path). */
export const APPS_RETURN_TO = "/integrations?tab=sources";

/** The params the backend adds to `/integrations?tab=migrate`, plus the
 *  `success` and `user_id` WooCommerce's approve screen adds to its return
 *  URL (`success=0` when the owner declined). */
export const OAUTH_RETURN_PARAMS = [
  "connected",
  "error",
  "connector",
  "success",
  "user_id",
] as const;

export interface OauthReturnParams {
  connected?: string | null;
  error?: string | null;
  connector?: string | null;
  /** WooCommerce's `success`: "0" means the owner declined. */
  success?: string | null;
  /** Display name for a connector id; the id itself when it has none. */
  label?: (id: string) => string;
}

export interface OauthReturn {
  kind: "success" | "error";
  /** The tool to reopen, when the redirect named one. */
  connector: string | null;
  message: string;
}

/**
 * Friendly copy per callback code. `name` is the tool's display name, or null
 * when the redirect did not say which tool (a provider's own error can come
 * back without `connector`). Any code not listed (`provider_error`, or a
 * provider's own string) is a generic failure: the raw code is never shown.
 */
export function oauthErrorMessage(
  code: string,
  name: string | null,
  connector: string | null = null
): string {
  // Meta refuses the connection when the lead permissions were switched off
  // on its consent screen (onchain-backend PR 1216).
  if (code === "verify_failed" && connector === "meta_lead_ads") {
    return "Meta didn't grant access to your leads. Connect again and leave every permission switched on.";
  }
  switch (code) {
    case "access_denied":
      return name
        ? `You cancelled on ${name}. Nothing was connected.`
        : "You cancelled the sign-in. Nothing was connected.";
    case "not_configured":
      return `Connecting ${name ?? "this tool"} isn't ready on our side yet. Nothing was connected.`;
    case "connect_failed":
      return name
        ? `${name} didn't accept the connection. Try again, or ask your ${name} admin.`
        : "The connection wasn't accepted. Try again, or ask your admin.";
    case "verify_failed":
      return name
        ? `We connected to ${name} but couldn't read your contacts. Check the connecting user has access to contacts, then try again.`
        : "We connected but couldn't read your contacts. Check the connecting user has access to contacts, then try again.";
    case "SHOPIFY_SHOP_IN_USE":
      return "This Shopify store is already connected to another OnchainSuite workspace. Disconnect it there first, or ask that workspace's owner.";
    case "invalid_shop":
      return "Shopify sent back a different store than the one you started with. Start again from here.";
    case "invalid_state":
    case "missing_code":
      return "The sign-in link expired. Start again.";
    default:
      return name
        ? `Couldn't connect ${name}. Try again, or ask your ${name} admin.`
        : "Couldn't connect. Try again.";
  }
}

/** A param's value, or null when it is missing or blank. */
function present(value?: string | null): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  return trimmed;
}

/** Null when the address carries neither `connected` nor `error`. */
export function oauthReturnMessage(
  params: OauthReturnParams
): OauthReturn | null {
  const nameOf = (id: string | null) =>
    id ? (params.label?.(id) ?? id) : null;
  const connected = present(params.connected);
  if (connected && present(params.success) === "0") {
    return {
      kind: "error",
      connector: connected,
      message: `${nameOf(connected)} wasn't approved. Nothing was connected.`,
    };
  }
  if (connected) {
    return {
      kind: "success",
      connector: connected,
      message: `${nameOf(connected)} connected`,
    };
  }
  const error = present(params.error);
  if (!error) return null;
  const connector = present(params.connector);
  return {
    kind: "error",
    connector,
    message: oauthErrorMessage(error, nameOf(connector), connector),
  };
}

/** The query string without the callback's params, `?`-prefixed or empty. */
export function withoutOauthParams(search: string): string {
  const params = new URLSearchParams(search);
  for (const k of OAUTH_RETURN_PARAMS) params.delete(k);
  const rest = params.toString();
  return rest ? `?${rest}` : "";
}

/** Where the backend lets a provider hand the person back to (2026-12-12). */
const RETURN_ROOTS = ["/integrations", "/campaigns", "/automations"];

/**
 * `returnTo` as the backend will accept it, or null to leave it off: a clean
 * path plus query under `/integrations`, `/campaigns` or `/automations`, with no `..`, no
 * encoded or doubled slashes, no backslash and no fragment. Anything else the
 * backend would refuse, so it is never sent.
 */
export function safeReturnTo(path: string | undefined): string | null {
  if (!path) return null;
  const [pathname] = path.split("?");
  if (/(^|\/)\.\.(\/|$)|%2f|%5c|\\|#|\/\//i.test(path)) return null;
  const allowed = RETURN_ROOTS.some(
    (root) => pathname === root || pathname.startsWith(`${root}/`)
  );
  return allowed ? path : null;
}

/**
 * The path to hand the backend as `returnTo`: where the person is now, minus
 * any callback params left from an earlier round trip, so they never stack.
 */
export function oauthReturnPath(pathname: string, search: string): string {
  return `${pathname}${withoutOauthParams(search)}`;
}
