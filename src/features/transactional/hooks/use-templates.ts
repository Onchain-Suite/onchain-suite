"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import type {
  CreateTemplateInput,
  EmailTemplate,
  SendTemplateTestInput,
  UpdateTemplateInput,
} from "../contracts";
import { toEmailFailure } from "../emails.service";
import {
  templateKeys,
  templateQueries,
  type TemplateRenderArgs,
} from "../templates.queries";
import { templatesService } from "../templates.service";
import { templateErrorCopy } from "../utils/templates";

export const reportTemplateError = (err: unknown) => {
  const copy = templateErrorCopy(toEmailFailure(err));
  toast.error(copy.title, { description: copy.body });
};

/** The workspace's templates, newest first, filtered on the server by `q`. */
export function useTemplateList(q: string) {
  const { organizationId } = useAccountOrg();
  const query = useInfiniteQuery(templateQueries.list(organizationId, q));
  return { ...query, organizationId };
}

export function useTemplate(idOrAlias: string | null) {
  const { organizationId } = useAccountOrg();
  return useQuery(templateQueries.detail(organizationId, idOrAlias));
}

export function useTemplateVersions(idOrAlias: string | null) {
  const { organizationId } = useAccountOrg();
  return useQuery(templateQueries.versions(organizationId, idOrAlias));
}

export type UseTemplateRenderParams = TemplateRenderArgs;

/**
 * A render of the saved draft (or a version) with the preview's values.
 * `revision` is the draft's `updated_at`, so each save re-renders once and an
 * unchanged draft is never asked twice. The last render stays on screen while
 * the next one loads.
 */
export function useTemplateRender(input: UseTemplateRenderParams) {
  const { organizationId } = useAccountOrg();
  return useQuery(templateQueries.render(organizationId, input));
}

interface SaveTemplateInput {
  key: string;
  body: UpdateTemplateInput;
}

/** Create, save the draft, publish and archive, each refreshing what it changed. */
export function useTemplateActions() {
  const { organizationId } = useAccountOrg();
  const queryClient = useQueryClient();
  const orgId = organizationId ?? undefined;
  const refreshList = () =>
    queryClient.invalidateQueries({
      queryKey: templateKeys.lists(organizationId),
    });
  const store = (t: EmailTemplate, key: string) =>
    queryClient.setQueryData(templateKeys.detail(organizationId, key), t);

  const create = useMutation({
    mutationFn: (input: CreateTemplateInput) =>
      templatesService.create(input, orgId),
    onSuccess: (t) => {
      store(t, t.id);
      refreshList();
    },
    onError: reportTemplateError,
  });

  /** The editor saves quietly; it shows its own "Saved" state and errors. */
  const save = useMutation({
    mutationFn: (input: SaveTemplateInput) =>
      templatesService.update(input.key, input.body, orgId),
    onSuccess: (t, input) => {
      store(t, input.key);
      refreshList();
    },
  });

  const publish = useMutation({
    mutationFn: (key: string) => templatesService.publish(key, orgId),
    onSuccess: (v, key) => {
      toast.success(`Published version ${v.version}.`, {
        description: "Sends without a version now use it.",
      });
      queryClient.invalidateQueries({
        queryKey: templateKeys.versions(organizationId, key),
      });
      queryClient.invalidateQueries({
        queryKey: templateKeys.detail(organizationId, key),
      });
      refreshList();
    },
    onError: reportTemplateError,
  });

  const archive = useMutation({
    mutationFn: (key: string) => templatesService.archive(key, orgId),
    onSuccess: () => {
      toast.success("Template archived.", {
        description: "Emails already sent with it still show their version.",
      });
      refreshList();
    },
    onError: reportTemplateError,
  });

  const sendTest = useMutation({
    mutationFn: ({ key, input }: SendTestArgs) =>
      templatesService.sendTest(key, input, orgId),
    onSuccess: (_r, { input }) =>
      toast.success(`Test sent to ${input.to}.`, {
        description: "It is in the message log with the live sends.",
      }),
    onError: reportTemplateError,
  });

  return { create, save, publish, archive, sendTest };
}

interface SendTestArgs {
  key: string;
  input: SendTemplateTestInput;
}
