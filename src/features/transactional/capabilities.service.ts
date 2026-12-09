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
import { DeveloperApiError, developerRequest } from "@/integrations";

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
  // Drafts T3, T7, T6: an older backend reads the last segment as an email
  // id and answers 404.
  layouts: (signal) => ({ method: "GET", url: "/emails/layouts", signal }),
  triggers: (signal) => ({ method: "GET", url: "/emails/triggers", signal }),
  simulator: (signal) => ({ method: "GET", url: "/emails/simulator", signal }),
  // Draft T4: an older backend refuses the unknown parameter with 422.
  templateFilter: (signal) => ({
    method: "GET",
    url: "/emails?limit=1&template=capability-probe",
    signal,
  }),
};

/** Which failed statuses mean "this backend does not have it". */
const MISSING_ON: Partial<Record<TransactionalPart, readonly number[]>> = {
  templateFilter: [404, 422],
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
        return capabilityFrom(
          { ok: false, status: err.status },
          MISSING_ON[part]
        );
      }
      throw err;
    }
  },
};
