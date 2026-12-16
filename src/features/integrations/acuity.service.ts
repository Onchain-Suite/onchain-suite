"use client";

import { integration, request } from "./connections.service";
import type {
  AcuityAppointmentType,
  AcuityConnectBody,
  AcuityDisconnected,
  AcuityRouting,
  AcuityStatus,
  LeadFormBody,
  LeadRoutingView,
} from "./contracts";
import {
  toAcuityAppointmentType,
  toAcuityDisconnected,
  toAcuityRouting,
  toAcuityStatus,
} from "./utils/acuity";
import { ConnectionsError } from "./utils/connection-errors";
import { toLeadRoutingView } from "./utils/lead-routing";

export type * from "./contracts/acuity";

const TIMEOUT_MS = 15_000;
/** Connect checks the key and registers two webhooks at Acuity, through a
 *  shared rate governor that may hold a call up to 10 s; disconnect deletes
 *  them. Both wait on Acuity. */
const ACUITY_TIMEOUT_MS = 45_000;
const acuity = (tail = "") => integration(`acuity${tail}`);

/**
 * Acuity Scheduling settings (onchain-backend PR 1217, API.md "Acuity
 * Scheduling"): connect with a User ID and API key, the webhooks' state,
 * and where bookings go, by default and per appointment type. OWNER/ADMIN
 * only. Errors are `ConnectionsError` with the backend's `ACUITY_*` code; a
 * route this server lacks is `NOT_DEPLOYED`. The API key goes out once in
 * the connect body and is never read back.
 */
export const acuityService = {
  async status(signal?: AbortSignal, orgId?: string): Promise<AcuityStatus> {
    const data = await request(
      { method: "GET", url: acuity("/status"), signal, timeout: TIMEOUT_MS },
      orgId
    );
    return toAcuityStatus(data);
  },

  /** Connect, reconnect with a new key, or repair missing webhooks. */
  async connect(
    body: AcuityConnectBody,
    orgId?: string
  ): Promise<AcuityStatus> {
    const data = await request(
      {
        method: "POST",
        url: acuity("/connect"),
        data: body,
        timeout: ACUITY_TIMEOUT_MS,
      },
      orgId
    );
    return toAcuityStatus(data);
  },

  async routing(signal?: AbortSignal, orgId?: string): Promise<AcuityRouting> {
    const data = await request(
      { method: "GET", url: acuity("/routing"), signal, timeout: TIMEOUT_MS },
      orgId
    );
    return toAcuityRouting(data);
  },

  /** The list, tags and consent mode every booking gets. */
  async saveDefault(
    body: LeadFormBody,
    orgId?: string
  ): Promise<LeadRoutingView> {
    const data = await request(
      {
        method: "PUT",
        url: acuity("/routing"),
        data: body,
        timeout: TIMEOUT_MS,
      },
      orgId
    );
    return toLeadRoutingView(data);
  },

  /** One appointment type's rule, added to the default for its bookings.
   *  Works before the type's first booking. */
  async saveAppointmentType(
    appointmentTypeId: string,
    body: LeadFormBody,
    orgId?: string
  ): Promise<AcuityAppointmentType> {
    const data = await request(
      {
        method: "PUT",
        url: acuity(
          `/appointment-types/${encodeURIComponent(appointmentTypeId)}`
        ),
        data: body,
        timeout: TIMEOUT_MS,
      },
      orgId
    );
    const type = toAcuityAppointmentType(data);
    if (!type) {
      throw new ConnectionsError(
        "The server did not return the appointment type.",
        "BAD_RESPONSE",
        200
      );
    }
    return type;
  },

  /** Deletes our webhooks at Acuity, then the key. Routing is kept. */
  async disconnect(orgId?: string): Promise<AcuityDisconnected> {
    const data = await request(
      { method: "DELETE", url: acuity(), timeout: ACUITY_TIMEOUT_MS },
      orgId
    );
    return toAcuityDisconnected(data);
  },
};
