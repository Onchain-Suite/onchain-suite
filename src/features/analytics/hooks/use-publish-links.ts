"use client";

import { toast } from "sonner";

import type { Dashboard } from "../contracts";
import { errorMessage } from "../utils/error-message";
import { useDashboardActions, useDashboardLinks } from "./use-dashboards";

async function copyLink(url: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(url);
    toast.success("Link copied");
  } catch {
    toast.error("Copy failed");
  }
}

/** A dashboard's published links: make one (and copy it), copy, turn off. */
export function usePublishLinks(dashboard: Dashboard) {
  const links = useDashboardLinks(dashboard.id, true);
  const { publish, revoke, local } = useDashboardActions();

  const create = (title: string) =>
    publish.mutate(
      { dashboard, title },
      {
        onSuccess: (link) => copyLink(link.url),
        onError: (e) =>
          toast.error(errorMessage(e, "Couldn't create the link")),
      }
    );

  const turnOff = (token: string) =>
    revoke.mutate(token, {
      onSuccess: () =>
        toast.success("Link turned off. It stops working at once"),
    });

  return {
    links: links.data ?? [],
    local,
    creating: publish.isPending,
    create,
    copy: copyLink,
    turnOff,
  };
}
