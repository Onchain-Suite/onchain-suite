"use client";

import {
  keepPreviousData,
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
  UpdateTemplateInput,
} from "../contracts";
import { toEmailFailure } from "../emails.service";
import { templatesService } from "../templates.service";
import { templateErrorCopy, templateKeys } from "../utils/templates";
import { DeveloperApiError } from "@/integrations";

/** 401, 403 and 404 will not change on a retry. */
const retryUnlessRefused = (count: number, err: unknown) =>
  !(
    err instanceof DeveloperApiError &&
    (err.status === 401 || err.status === 403 || err.status === 404)
  ) && count < 1;

export const reportTemplateError = (err: unknown) => {
  const copy = templateErrorCopy(toEmailFailure(err));
  toast.error(copy.title, { description: copy.body });
};

/** The workspace's templates, newest first, filtered on the server by `q`. */
export function useTemplateList(q: string) {
  const { organizationId } = useAccountOrg();
  const query = useInfiniteQuery({
    queryKey: templateKeys.list(organizationId, q),
    enabled: Boolean(organizationId),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam, signal }) =>
      templatesService.list(q, pageParam, organizationId ?? undefined, signal),
    getNextPageParam: (last) => (last.has_more ? last.next_cursor : null),
    placeholderData: keepPreviousData,
    retry: retryUnlessRefused,
  });
  return { ...query, organizationId };
}

export function useTemplate(idOrAlias: string | null) {
  const { organizationId } = useAccountOrg();
  return useQuery({
    queryKey: templateKeys.detail(organizationId, idOrAlias),
    enabled: Boolean(organizationId && idOrAlias),
    queryFn: ({ signal }) =>
      templatesService.get(
        idOrAlias as string,
        organizationId ?? undefined,
        signal
      ),
    retry: retryUnlessRefused,
  });
}

export function useTemplateVersions(idOrAlias: string | null) {
  const { organizationId } = useAccountOrg();
  return useQuery({
    queryKey: templateKeys.versions(organizationId, idOrAlias),
    enabled: Boolean(organizationId && idOrAlias),
    queryFn: ({ signal }) =>
      templatesService.versions(
        idOrAlias as string,
        organizationId ?? undefined,
        signal
      ),
    retry: retryUnlessRefused,
  });
}

export interface UseTemplateRenderParams {
  idOrAlias: string | null;
  revision: string;
  version: number | null;
  variables: Record<string, string>;
}

/**
 * A render of the saved draft (or a version) with the preview's values.
 * `revision` is the draft's `updated_at`, so each save re-renders once and an
 * unchanged draft is never asked twice. The last render stays on screen while
 * the next one loads.
 */
export function useTemplateRender(input: UseTemplateRenderParams) {
  const { organizationId } = useAccountOrg();
  const { idOrAlias, revision, version, variables } = input;
  return useQuery({
    queryKey: templateKeys.render(
      organizationId,
      idOrAlias,
      revision,
      version,
      variables
    ),
    enabled: Boolean(organizationId && idOrAlias),
    queryFn: ({ signal }) =>
      templatesService.validate(
        idOrAlias as string,
        { variables, ...(version !== null ? { version } : {}) },
        organizationId ?? undefined,
        signal
      ),
    placeholderData: keepPreviousData,
    retry: false,
  });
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
      queryKey: [...templateKeys.all(organizationId), "list"],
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

  return { create, save, publish, archive };
}
