import {
  infiniteQueryOptions,
  keepPreviousData,
  queryOptions,
} from "@tanstack/react-query";

import { templatesService } from "./templates.service";
import { DeveloperApiError } from "@/integrations";

/** Query keys, scoped to the workspace so a switch never shows another's. */
export const templateKeys = {
  all: (orgId: string | null) => ["emails-api", "templates", orgId] as const,
  /** Prefix of every list query (any search text), for invalidation. */
  lists: (orgId: string | null) =>
    [...templateKeys.all(orgId), "list"] as const,
  list: (orgId: string | null, q: string) =>
    ["emails-api", "templates", orgId, "list", { q }] as const,
  detail: (orgId: string | null, idOrAlias: string | null) =>
    ["emails-api", "templates", orgId, "detail", idOrAlias] as const,
  versions: (orgId: string | null, idOrAlias: string | null) =>
    ["emails-api", "templates", orgId, "versions", idOrAlias] as const,
  render: (
    orgId: string | null,
    idOrAlias: string | null,
    revision: string,
    version: number | null,
    variables: Record<string, string>
  ) =>
    [
      "emails-api",
      "templates",
      orgId,
      "render",
      idOrAlias,
      { revision, version, variables },
    ] as const,
};

/** 401, 403 and 404 will not change on a retry. */
export const retryUnlessRefused = (count: number, err: unknown) =>
  !(
    err instanceof DeveloperApiError &&
    (err.status === 401 || err.status === 403 || err.status === 404)
  ) && count < 1;

export interface TemplateRenderArgs {
  idOrAlias: string | null;
  revision: string;
  version: number | null;
  variables: Record<string, string>;
}

export const templateQueries = {
  /** Newest first, filtered on the server by `q`. */
  list: (orgId: string | null, q: string) =>
    infiniteQueryOptions({
      queryKey: templateKeys.list(orgId, q),
      enabled: Boolean(orgId),
      initialPageParam: null as string | null,
      queryFn: ({ pageParam, signal }) =>
        templatesService.list(q, pageParam, orgId ?? undefined, signal),
      getNextPageParam: (last) => (last.has_more ? last.next_cursor : null),
      placeholderData: keepPreviousData,
      retry: retryUnlessRefused,
    }),

  detail: (orgId: string | null, idOrAlias: string | null) =>
    queryOptions({
      queryKey: templateKeys.detail(orgId, idOrAlias),
      enabled: Boolean(orgId && idOrAlias),
      queryFn: ({ signal }) =>
        templatesService.get(idOrAlias as string, orgId ?? undefined, signal),
      retry: retryUnlessRefused,
    }),

  versions: (orgId: string | null, idOrAlias: string | null) =>
    queryOptions({
      queryKey: templateKeys.versions(orgId, idOrAlias),
      enabled: Boolean(orgId && idOrAlias),
      queryFn: ({ signal }) =>
        templatesService.versions(
          idOrAlias as string,
          orgId ?? undefined,
          signal
        ),
      retry: retryUnlessRefused,
    }),

  /** A render of the saved draft (or a version); the last render stays on screen while the next loads. */
  render: (orgId: string | null, args: TemplateRenderArgs) => {
    const { idOrAlias, revision, version, variables } = args;
    return queryOptions({
      queryKey: templateKeys.render(
        orgId,
        idOrAlias,
        revision,
        version,
        variables
      ),
      enabled: Boolean(orgId && idOrAlias),
      queryFn: ({ signal }) =>
        templatesService.validate(
          idOrAlias as string,
          { variables, ...(version !== null ? { version } : {}) },
          orgId ?? undefined,
          signal
        ),
      placeholderData: keepPreviousData,
      retry: false,
    });
  },
};
