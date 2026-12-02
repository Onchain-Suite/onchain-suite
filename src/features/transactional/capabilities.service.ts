"use client";

import type { AxiosRequestConfig } from "axios";

/**
 * Probes for the parts of Transactional that newer backends add. Each asks
 * the part's own endpoint and reports whether it is there; see
 * `utils/capabilities.ts` for the rule (only a 404 hides a part).
 */
import {
  type Capability,
  capabilityFrom,
  type TransactionalPart,
} from "./utils/capabilities";
import {
  DeveloperApiError,
  developerRequest,
} from "@/features/integrations/developer.service";

const PROBES: Record<
  TransactionalPart,
  (signal?: AbortSignal) => AxiosRequestConfig
> = {
  templates: (signal) => ({
    method: "GET",
    url: "/emails/templates?limit=1",
    signal,
  }),
  settings: (signal) => ({ method: "GET", url: "/emails/settings", signal }),
  // There is nothing to read on `/emails/otp`. An empty body is refused by
  // validation (or by auth) before anything is stored or sent; only a backend
  // without the route answers 404.
  otp: (signal) => ({ method: "POST", url: "/emails/otp", data: {}, signal }),
};

export const capabilitiesService = {
  async probe(
    part: TransactionalPart,
    orgId?: string,
    signal?: AbortSignal
  ): Promise<Exclude<Capability, "checking">> {
    try {
      await developerRequest<unknown>(PROBES[part](signal), orgId);
      return capabilityFrom({ ok: true });
    } catch (err) {
      if (err instanceof DeveloperApiError) {
        return capabilityFrom({ ok: false, status: err.status });
      }
      throw err;
    }
  },
};
