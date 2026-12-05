import type { AxiosError } from "axios";

import { apiClient } from "@/lib/api-client";
import { isJsonObject } from "@/lib/utils";

import { extractData, orgHeaders, request } from "./audience-request";
import type {
  AudienceAttributeKey,
  AudienceAttributeValuesResponse,
  AudienceSearchParams,
  AudienceTag,
  CreateTagBody,
  DeleteTagResult,
  TagBackedList,
} from "./contracts";

/**
 * Thrown by {@link audienceService.deleteTag} when the tag defines one or more
 * lists (backend 400 `TAG_BACKS_LISTS`). Carries the affected `lists` so the UI
 * can name them before offering a forced delete. `instanceof` this, or check
 * `.code === "TAG_BACKS_LISTS"`.
 */
export class TagBacksListsError extends Error {
  readonly code = "TAG_BACKS_LISTS" as const;
  readonly lists: TagBackedList[];
  constructor(lists: TagBackedList[], message?: string) {
    super(message ?? "This tag defines one or more lists.");
    this.name = "TagBacksListsError";
    this.lists = lists;
  }
}

/** Narrow an unknown payload into `{ id, name }[]` list rows. */
const toTagBackedLists = (value: unknown): TagBackedList[] => {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry): TagBackedList | null => {
      if (!isJsonObject(entry)) return null;
      const id =
        typeof entry.id === "string"
          ? entry.id
          : typeof entry.id === "number"
            ? String(entry.id)
            : "";
      const name = typeof entry.name === "string" ? entry.name : "";
      if (!id && !name) return null;
      return { id, name };
    })
    .filter((row): row is TagBackedList => row !== null);
};

export const audienceTagsService = {
  listTags(orgId?: string) {
    return request<
      { items?: AudienceTag[]; data?: AudienceTag[] } | AudienceTag[]
    >({ method: "GET", url: "/audience/tags" }, orgId);
  },

  createTag(body: CreateTagBody, orgId?: string) {
    return request<AudienceTag>(
      { method: "POST", url: "/audience/tags", data: body },
      orgId
    );
  },

  /**
   * `PATCH /audience/tags/{tagId}` `{ name }` - renames the tag IN PLACE (the
   * id is stable, so a list's `criteria.tagIds` keeps pointing at it). Rejects
   * with the friendly message on 400 `TAG_NAME_TAKEN`; callers key off it.
   */
  renameTag(tagId: string, name: string, orgId?: string) {
    return request<AudienceTag>(
      {
        method: "PATCH",
        url: `/audience/tags/${encodeURIComponent(tagId)}`,
        data: { name },
      },
      orgId
    );
  },

  /**
   * `DELETE /audience/tags/{tagId}` (query `?force=true` only when forced).
   * When the tag backs a list the backend refuses with 400 `TAG_BACKS_LISTS`
   * and lists the affected lists in the body; the shared `request` helper would
   * flatten that to a message, so this call talks to axios directly and rejects
   * with a {@link TagBacksListsError} exposing `{ code, lists }`. Never pass
   * `force` on the first try - surface the lists, confirm, then retry forced.
   */
  deleteTag(
    tagId: string,
    opts?: { force?: boolean },
    orgId?: string
  ): Promise<DeleteTagResult> {
    const headers = orgHeaders(orgId);
    return apiClient
      .request<unknown>({
        method: "DELETE",
        url: `/audience/tags/${encodeURIComponent(tagId)}`,
        params: opts?.force ? { force: true } : undefined,
        headers,
      })
      .then((res) => extractData<DeleteTagResult>(res.data))
      .catch((e) => {
        const err = e as AxiosError<unknown>;
        const data = err.response?.data;
        // The refusal body nests under `.error` (message/code/lists); some
        // shapes put fields at the top level - read both.
        const nested =
          isJsonObject(data) && isJsonObject(data.error) ? data.error : null;
        const codeSource = nested ?? (isJsonObject(data) ? data : null);
        const code =
          codeSource && typeof codeSource.code === "string"
            ? codeSource.code
            : undefined;
        if (code === "TAG_BACKS_LISTS") {
          const lists = toTagBackedLists(
            nested?.lists ?? (isJsonObject(data) ? data.lists : undefined)
          );
          const message =
            codeSource && typeof codeSource.message === "string"
              ? codeSource.message
              : undefined;
          throw new TagBacksListsError(lists, message);
        }
        const message =
          codeSource && typeof codeSource.message === "string"
            ? codeSource.message
            : (err.message ?? "Couldn't delete tag");
        throw new Error(String(message), { cause: e });
      });
  },

  listAttributes(params?: AudienceSearchParams, orgId?: string) {
    return request<{ keys: AudienceAttributeKey[] }>(
      { method: "GET", url: "/audience/attributes", params },
      orgId
    );
  },

  listAttributeKeys(params?: AudienceSearchParams, orgId?: string) {
    return request<{ keys: AudienceAttributeKey[] }>(
      { method: "GET", url: "/audience/attributes/keys", params },
      orgId
    );
  },

  listAttributeValues(
    key: string,
    params?: AudienceSearchParams,
    orgId?: string
  ) {
    return request<AudienceAttributeValuesResponse>(
      {
        method: "GET",
        url: `/audience/attributes/${encodeURIComponent(key)}/values`,
        params,
      },
      orgId
    );
  },
};
