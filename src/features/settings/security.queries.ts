import { queryOptions } from "@tanstack/react-query";

import { getSecurityStatus, listPasskeys } from "@/lib/passkey";

export const securityKeys = {
  status: () => ["security-status"] as const,
  passkeys: () => ["settings", "passkeys"] as const,
};

export const securityQueries = {
  status: () =>
    queryOptions({
      queryKey: securityKeys.status(),
      queryFn: ({ signal }) => getSecurityStatus(signal),
    }),
  passkeys: () =>
    queryOptions({
      queryKey: securityKeys.passkeys(),
      queryFn: ({ signal }) => listPasskeys(signal),
    }),
};
