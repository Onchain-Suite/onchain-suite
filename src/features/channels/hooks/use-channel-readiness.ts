"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import type {
  ChannelId,
  ChannelReadiness,
  SocialChannelId,
} from "../types/channel";
import {
  deriveChannelReadiness,
  type ReadinessInputs,
  type UnreadableReason,
} from "../utils/readiness";
import { useSenderDomains } from "./use-sender-domains";
import { connectionState, useConnections } from "@/integrations";
import { inAppQueries, pushCredentialsQueries } from "@/settings";

export interface UseChannelReadinessResult {
  readiness: ChannelReadiness[];
  /** The facts the list was derived from, for each channel's own progress. */
  inputs: ReadinessInputs;
  isLoading: boolean;
}

/**
 * Derives the readiness of every sending channel from the real email / in-app /
 * push services and the saved social connections. The UI consumes this one
 * list instead of knowing how each channel's setup works.
 */
export function useChannelReadiness(): UseChannelReadinessResult {
  const { organizationId } = useAccountOrg();
  // The social channels' saved connections, shared with the connect panels.
  // It also says whether this viewer may read push, in-app and connections at
  // all: those reads are owner/admin only, so other roles skip them.
  const social = useConnections();
  const enabled = Boolean(organizationId) && social.canManage;

  // Shared with the email panel, so a domain verified there shows here at once.
  const { query: domainsQuery } = useSenderDomains();

  // Shares the cache with the Settings in-app card (same key + read).
  const inappQuery = useQuery({
    ...inAppQueries.status(organizationId),
    enabled,
  });

  const pushQuery = useQuery({
    // Same entry as the credentials card, so saving one there shows here at once.
    ...pushCredentialsQueries.list(organizationId),
    enabled,
  });

  const inputs = useMemo((): ReadinessInputs => {
    const domainStatuses = (domainsQuery.data ?? []).map((d) => d.status);
    const status = inappQuery.data;
    const hasKey =
      Boolean(status?.publishableKeys.production) ||
      Boolean(status?.publishableKeys.test);
    const creds = pushQuery.data ?? [];
    const list = social.connections ?? [];
    const stateOf = (id: SocialChannelId) =>
      connectionState(list.find((c) => c.connector === id));

    const unreadable: Partial<Record<ChannelId, UnreadableReason>> = {};
    const socialIds: SocialChannelId[] = [
      "x",
      "whatsapp",
      "sms",
      "telegram",
      "discord",
      "farcaster",
    ];
    if (domainsQuery.isError) unreadable.email = "error";
    if (!social.roleLoading && !social.canManage) {
      unreadable.push = "role";
      for (const id of socialIds) unreadable[id] = "role";
    } else {
      if (inappQuery.isError || pushQuery.isError) unreadable.push = "error";
      if (social.error) for (const id of socialIds) unreadable[id] = "error";
    }

    return {
      unreadable,
      domainStatuses,
      webPush: {
        hasKey,
        sessionCount: status?.sessionCount ?? null,
        installed: status?.installed ?? null,
      },
      mobilePush: {
        hasCredential: creds.length > 0,
        hasVerified: creds.some((c) => c.verified),
      },
      social: {
        x: stateOf("x"),
        whatsapp: stateOf("whatsapp"),
        sms: stateOf("sms"),
        telegram: stateOf("telegram"),
        discord: stateOf("discord"),
        farcaster: stateOf("farcaster"),
      },
    };
  }, [
    domainsQuery.data,
    domainsQuery.isError,
    inappQuery.data,
    inappQuery.isError,
    pushQuery.data,
    pushQuery.isError,
    social.connections,
    social.canManage,
    social.roleLoading,
    social.error,
  ]);
  const readiness = useMemo(() => deriveChannelReadiness(inputs), [inputs]);

  return {
    readiness,
    inputs,
    isLoading:
      domainsQuery.isLoading ||
      (enabled && (inappQuery.isLoading || pushQuery.isLoading)) ||
      social.isLoading,
  };
}
