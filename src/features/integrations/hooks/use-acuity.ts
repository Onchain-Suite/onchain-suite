"use client";

import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { acuityService } from "../acuity.service";
import { appsKeys } from "../apps.queries";
import type {
  AcuityConnectBody,
  AcuityRouting,
  AcuityStatus,
  LeadFormBody,
} from "../contracts";

/** Every Acuity read, under one prefix so disconnect clears them all. */
export const acuityKeys = {
  all: [...appsKeys.all, "acuity"] as const,
  status: (orgId: string | null) =>
    [...acuityKeys.all, "status", orgId] as const,
  routing: (orgId: string | null) =>
    [...acuityKeys.all, "routing", orgId] as const,
};

const orgArg = (orgId: string | null) => orgId ?? undefined;

/** The status read, shared by the panel and the Sources card's status. A
 *  4xx or a missing route will not fix itself on retry. */
export const acuityStatusQuery = (orgId: string | null) =>
  queryOptions({
    queryKey: acuityKeys.status(orgId),
    queryFn: ({ signal }) => acuityService.status(signal, orgArg(orgId)),
    retry: false,
    staleTime: 30_000,
  });

/** The connection, the webhooks' state and the delivery count. */
export function useAcuityStatus(orgId: string | null, enabled: boolean) {
  return useQuery({
    ...acuityStatusQuery(orgId),
    enabled: enabled && Boolean(orgId),
  });
}

export function useAcuityRouting(orgId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: acuityKeys.routing(orgId),
    queryFn: ({ signal }) => acuityService.routing(signal, orgArg(orgId)),
    enabled: enabled && Boolean(orgId),
    retry: false,
    staleTime: 60_000,
  });
}

export interface SaveAppointmentTypeVars {
  appointmentTypeId: string;
  body: LeadFormBody;
}

const NOT_CONNECTED: AcuityStatus = {
  connected: false,
  account: null,
  webhooks: [],
  webhooksState: "none",
  reconnectRequired: false,
  verifiedAt: null,
  connectedAt: null,
  deliveries: 0,
  lastDeliveryAt: null,
  lastError: null,
  lastErrorAt: null,
};

/** Every Acuity write. Connect answers the new status, written straight in.
 *  Routing saves show at once and roll back on failure. */
export function useAcuityMutations(orgId: string | null) {
  const qc = useQueryClient();
  const statusKey = acuityKeys.status(orgId);
  const routingKey = acuityKeys.routing(orgId);

  const patchRouting = async (patch: (r: AcuityRouting) => AcuityRouting) => {
    await qc.cancelQueries({ queryKey: routingKey });
    const prev = qc.getQueryData<AcuityRouting>(routingKey);
    qc.setQueryData<AcuityRouting>(routingKey, (r) => (r ? patch(r) : r));
    return { prev };
  };
  const rollback = (ctx: { prev?: AcuityRouting } | undefined) => {
    if (ctx?.prev) qc.setQueryData(routingKey, ctx.prev);
  };

  const connect = useMutation({
    mutationFn: (body: AcuityConnectBody) =>
      acuityService.connect(body, orgArg(orgId)),
    onSuccess: (status) => qc.setQueryData(statusKey, status),
  });

  const saveDefault = useMutation({
    mutationFn: (body: LeadFormBody) =>
      acuityService.saveDefault(body, orgArg(orgId)),
    onMutate: (body) =>
      patchRouting((r) => ({ ...r, default: { ...r.default, ...body } })),
    onError: (_e, _v, ctx) => rollback(ctx),
    onSuccess: (rule) =>
      qc.setQueryData<AcuityRouting>(routingKey, (r) =>
        r ? { ...r, default: rule } : r
      ),
  });

  const saveAppointmentType = useMutation({
    mutationFn: ({ appointmentTypeId, body }: SaveAppointmentTypeVars) =>
      acuityService.saveAppointmentType(appointmentTypeId, body, orgArg(orgId)),
    onMutate: ({ appointmentTypeId, body }) =>
      patchRouting((r) => ({
        ...r,
        appointmentTypes: r.appointmentTypes.map((t) =>
          t.appointmentTypeId === appointmentTypeId ? { ...t, ...body } : t
        ),
      })),
    onError: (_e, _v, ctx) => rollback(ctx),
    onSuccess: (type) =>
      qc.setQueryData<AcuityRouting>(routingKey, (r) =>
        r
          ? {
              ...r,
              appointmentTypes: r.appointmentTypes.map((t) =>
                t.appointmentTypeId === type.appointmentTypeId ? type : t
              ),
            }
          : r
      ),
  });

  const disconnect = useMutation({
    mutationFn: () => acuityService.disconnect(orgArg(orgId)),
    onSuccess: () => {
      qc.setQueryData(statusKey, NOT_CONNECTED);
      qc.invalidateQueries({ queryKey: acuityKeys.all });
    },
  });

  return { connect, saveDefault, saveAppointmentType, disconnect };
}
