"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { appsKeys } from "../apps.queries";
import { calendlyService } from "../calendly.service";
import { connectionsKeys } from "../connections.queries";
import type { CalendlyRouting, LeadRoutingBody } from "../contracts";

/** Every Calendly read, under one prefix so disconnect clears them all. */
export const calendlyKeys = {
  all: [...appsKeys.all, "calendly"] as const,
  status: (orgId: string | null) =>
    [...calendlyKeys.all, "status", orgId] as const,
  routing: (orgId: string | null) =>
    [...calendlyKeys.all, "routing", orgId] as const,
};

const orgArg = (orgId: string | null) => orgId ?? undefined;

/** The connection, the booking webhook and the booking count. */
export function useCalendlyStatus(orgId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: calendlyKeys.status(orgId),
    queryFn: ({ signal }) => calendlyService.status(signal, orgArg(orgId)),
    enabled: enabled && Boolean(orgId),
    retry: false,
    staleTime: 30_000,
  });
}

export function useCalendlyRouting(orgId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: calendlyKeys.routing(orgId),
    queryFn: ({ signal }) => calendlyService.routing(signal, orgArg(orgId)),
    enabled: enabled && Boolean(orgId),
    retry: false,
    staleTime: 60_000,
  });
}

export interface SaveEventTypeVars {
  eventTypeId: string;
  body: LeadRoutingBody;
}

/** Every Calendly write. Routing saves show at once and roll back on
 *  failure; "Try again" writes the new status straight in, and re-reads it
 *  when Calendly refuses (the server stored why). */
export function useCalendlyMutations(orgId: string | null) {
  const qc = useQueryClient();
  const statusKey = calendlyKeys.status(orgId);
  const routingKey = calendlyKeys.routing(orgId);

  const patchRouting = async (
    patch: (r: CalendlyRouting) => CalendlyRouting
  ) => {
    await qc.cancelQueries({ queryKey: routingKey });
    const prev = qc.getQueryData<CalendlyRouting>(routingKey);
    qc.setQueryData<CalendlyRouting>(routingKey, (r) => (r ? patch(r) : r));
    return { prev };
  };
  const rollback = (ctx: { prev?: CalendlyRouting } | undefined) => {
    if (ctx?.prev) qc.setQueryData(routingKey, ctx.prev);
  };

  const retryWebhook = useMutation({
    mutationFn: () => calendlyService.retryWebhook(orgArg(orgId)),
    onSuccess: (status) => qc.setQueryData(statusKey, status),
    onError: () => qc.invalidateQueries({ queryKey: statusKey }),
  });

  const saveDefault = useMutation({
    mutationFn: (body: LeadRoutingBody) =>
      calendlyService.saveDefault(body, orgArg(orgId)),
    onMutate: (body) => patchRouting((r) => ({ ...r, default: body })),
    onError: (_e, _v, ctx) => rollback(ctx),
    onSuccess: (rule) =>
      qc.setQueryData<CalendlyRouting>(routingKey, (r) =>
        r ? { ...r, default: rule } : r
      ),
  });

  const saveEventType = useMutation({
    mutationFn: ({ eventTypeId, body }: SaveEventTypeVars) =>
      calendlyService.saveEventType(eventTypeId, body, orgArg(orgId)),
    onMutate: ({ eventTypeId, body }) =>
      patchRouting((r) => ({
        ...r,
        eventTypes: r.eventTypes.map((t) =>
          t.eventTypeId === eventTypeId ? { ...t, ...body } : t
        ),
      })),
    onError: (_e, _v, ctx) => rollback(ctx),
    onSuccess: (rule) =>
      qc.setQueryData<CalendlyRouting>(routingKey, (r) =>
        r
          ? {
              ...r,
              eventTypes: r.eventTypes.map((t) =>
                t.eventTypeId === rule.eventTypeId ? rule : t
              ),
            }
          : r
      ),
  });

  const disconnect = useMutation({
    mutationFn: () => calendlyService.disconnect(orgArg(orgId)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: calendlyKeys.all });
      qc.invalidateQueries({ queryKey: connectionsKeys.all });
    },
  });

  return { retryWebhook, saveDefault, saveEventType, disconnect };
}
