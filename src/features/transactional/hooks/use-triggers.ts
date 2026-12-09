"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import type {
  ChainTrigger,
  CreateTriggerInput,
  SimulateTriggerInput,
} from "../contracts";
import { emailLogKeys } from "../emails.queries";
import { triggerKeys, triggerQueries } from "../triggers.queries";
import { triggersService } from "../triggers.service";
import { reportTemplateError } from "./use-templates";

/** The workspace's chain triggers, once the backend serves them (draft T7). */
export function useTriggers(available: boolean) {
  const { organizationId } = useAccountOrg();
  return useQuery(triggerQueries.list(organizationId, available));
}

interface SetActiveArgs {
  id: string;
  active: boolean;
}

interface SimulateArgs {
  trigger: ChainTrigger;
  input: SimulateTriggerInput;
}

/**
 * Create, pause or resume, remove and simulate. Pausing is optimistic: the
 * switch moves at once and moves back if the server refuses.
 */
export function useTriggerActions() {
  const { organizationId } = useAccountOrg();
  const queryClient = useQueryClient();
  const orgId = organizationId ?? undefined;
  const key = triggerKeys.all(organizationId);
  const refresh = () => queryClient.invalidateQueries({ queryKey: key });

  const create = useMutation({
    mutationFn: (input: CreateTriggerInput) =>
      triggersService.create(input, orgId),
    onSuccess: () =>
      toast.success("Trigger on.", {
        description: "Matching events now queue an email.",
      }),
    onError: reportTemplateError,
    onSettled: refresh,
  });

  const setActive = useMutation({
    mutationFn: ({ id, active }: SetActiveArgs) =>
      triggersService.setActive(id, active, orgId),
    onMutate: async ({ id, active }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const before = queryClient.getQueryData<ChainTrigger[]>(key);
      queryClient.setQueryData<ChainTrigger[]>(key, (rows) =>
        rows?.map((t) => (t.id === id ? { ...t, active } : t))
      );
      return { before };
    },
    onError: (err, _vars, ctx) => {
      queryClient.setQueryData(key, ctx?.before);
      reportTemplateError(err);
    },
    onSuccess: (t) =>
      toast.success(
        t.active
          ? "Trigger on."
          : "Trigger paused. Events are not queued while it is off."
      ),
    onSettled: refresh,
  });

  const remove = useMutation({
    mutationFn: (id: string) => triggersService.remove(id, orgId),
    onSuccess: () => toast.success("Trigger removed."),
    onError: reportTemplateError,
    onSettled: refresh,
  });

  const simulate = useMutation({
    mutationFn: ({ trigger, input }: SimulateArgs) =>
      triggersService.simulate(trigger.id, input, orgId),
    onSuccess: ({ ids }, { trigger }) => {
      toast.success(
        ids.length
          ? `${trigger.event} simulated. ${ids.length === 1 ? "One email is" : `${ids.length} emails are`} in the test log.`
          : "Simulated. No email was queued: the event matched no active trigger."
      );
      queryClient.invalidateQueries({
        queryKey: emailLogKeys.all(organizationId),
      });
    },
    onError: reportTemplateError,
  });

  return { create, setActive, remove, simulate };
}
