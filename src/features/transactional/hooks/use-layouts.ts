"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import type { SaveLayoutInput } from "../contracts";
import { layoutKeys, layoutQueries } from "../layouts.queries";
import { layoutsService } from "../layouts.service";
import { templateKeys } from "../templates.queries";
import { reportTemplateError } from "./use-templates";

/** The workspace's layouts, once the backend serves them (draft T3). */
export function useLayouts(available: boolean) {
  const { organizationId } = useAccountOrg();
  return useQuery(layoutQueries.list(organizationId, available));
}

interface SaveLayoutArgs {
  id: string | null;
  input: SaveLayoutInput;
}

export function useLayoutActions() {
  const { organizationId } = useAccountOrg();
  const queryClient = useQueryClient();
  const orgId = organizationId ?? undefined;
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: layoutKeys.all(organizationId) });
    // Templates that used a removed layout change how they render.
    queryClient.invalidateQueries({
      queryKey: templateKeys.all(organizationId),
    });
  };

  const save = useMutation({
    mutationFn: ({ id, input }: SaveLayoutArgs) =>
      id
        ? layoutsService.update(id, input, orgId)
        : layoutsService.create(input, orgId),
    onSuccess: () =>
      toast.success("Layout saved.", {
        description: "Templates using it pick it up at their next publish.",
      }),
    onError: reportTemplateError,
    onSettled: refresh,
  });

  const remove = useMutation({
    mutationFn: (id: string) => layoutsService.remove(id, orgId),
    onSuccess: () =>
      toast.success("Layout removed.", {
        description: "Templates that used it now send their HTML as it is.",
      }),
    onError: reportTemplateError,
    onSettled: refresh,
  });

  return { save, remove };
}
