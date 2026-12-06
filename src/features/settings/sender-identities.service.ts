"use client";

import { senderIdentitiesDomainsService } from "./sender-identities-domains.service";
import { senderIdentitiesIdentitiesService } from "./sender-identities-identities.service";

/**
 * Entry of the sender domains & identities API (docs/backend.md - "Sender
 * domains & identities - frontend integration guide"). Transport is split by
 * family into `sender-identities-*.service.ts`; this composes them so
 * `senderIdentitiesService.x(...)` keeps working unchanged. Wire types live in
 * `./contracts`, normalizers in `./utils/sender-identities-normalize`, query
 * options in `./sender-identities.queries`; all are re-exported here.
 *
 * Send-time resolution (backend): explicit campaign/node sender → org default
 * identity → most-recently-verified identity → platform fallback
 * (DoNotReply@…azurecomm.net).
 */
export const senderIdentitiesService = {
  ...senderIdentitiesIdentitiesService,
  ...senderIdentitiesDomainsService,
};

export type {
  CreateSenderIdentityBody,
  DomainAuthMap,
  DomainAuthState,
  DomainProvisionProvider,
  DomainProvisionRecord,
  DomainProvisionResult,
  DomainStatusResponse,
  SenderDomainRecord,
  SenderIdentity,
  SenderIdentityStatus,
} from "./contracts";
export {
  senderIdentitiesKeys,
  senderIdentitiesQueries,
  senderIdentitiesSelectors,
} from "./sender-identities.queries";
export {
  extractDomainAuthMap,
  normalizeSenderIdentities,
  resolveExplicitStatus,
} from "./utils/sender-identities-normalize";
