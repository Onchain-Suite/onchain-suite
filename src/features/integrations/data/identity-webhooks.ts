import type { IdentityWebhookVendor } from "../types/connectors";

/**
 * The identity providers that post user events to us as they happen, on top
 * of the scheduled sync, keyed by backend connector id. A connector not here
 * has no live-updates section.
 */
export const IDENTITY_WEBHOOKS: Readonly<
  Record<string, IdentityWebhookVendor>
> = {
  privy: { where: "Privy dashboard → Webhooks", secretPrefix: "whsec_" },
  clerk: { where: "Clerk dashboard → Webhooks", secretPrefix: "whsec_" },
  dynamic: {
    where: "Fireblocks (formerly Dynamic) dashboard → Developers → Webhooks",
  },
  para: { where: "Para developer portal → Webhooks" },
};

export const identityWebhookFor = (
  connector: string
): IdentityWebhookVendor | null =>
  Object.prototype.hasOwnProperty.call(IDENTITY_WEBHOOKS, connector)
    ? IDENTITY_WEBHOOKS[connector]
    : null;
