/**
 * Backend contracts for the intelligence query, cache and upload request
 * shapes (`docs/backend.md` intelligence section). Types only - no runtime code.
 */

/** `?page=&limit=` query of the paged intelligence reads. */
export interface IntelligencePageParams {
  page?: number;
  limit?: number;
}

/** Paged query with a free-text `search`. */
export interface IntelligenceSearchParams extends IntelligencePageParams {
  search?: string;
}

/** Body of `POST /intelligence/query/run`. */
export interface IntelligenceRunQueryBody {
  query: string;
}

/** Body of `POST /intelligence/query/generate-sql`. */
export interface IntelligenceGenerateSqlBody {
  prompt: string;
  mode?: "fast" | "best";
}

/** Query of `GET /intelligence/query/cache`. */
export interface IntelligenceQueryCacheParams extends IntelligencePageParams {
  chain?: string;
  resourceType?: string;
  subjectAddress?: string;
}

/** `DELETE /intelligence/query/cache/:cacheId` result. */
export interface IntelligenceQueryCacheDeleteResult {
  deleted?: boolean;
  cacheId?: string;
}

/** The CSV export of a query, ready to save. */
export interface IntelligenceCsvDownload {
  blob: Blob;
  filename: string;
}

/** `POST /storage/upload/sync` data: the id the agent later resolves to text. */
export interface IntelligenceUploadSyncData {
  fileId?: string;
  url?: string;
}

/** A chat attachment once uploaded: the file id and its display name. */
export interface IntelligenceChatAttachment {
  id: string;
  name: string;
}
