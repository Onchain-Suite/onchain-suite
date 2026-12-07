/**
 * Backend error code returned by `PUT /automations/{id}/builder` and
 * `POST /automations/{id}/publish` when the graph can't be saved or published.
 * Its `message` is the useless "Automation builder graph is invalid" - the
 * actionable part is the `errors` / `warnings` arrays that ride along with it,
 * which is what this module digs out.
 */
export const AUTOMATION_BUILDER_INVALID = "AUTOMATION_BUILDER_INVALID";

export interface ApiErrorFields {
  code?: string;
  /** `error.details` from the response envelope. */
  details?: unknown;
  /** The whole response body, so issue arrays hung off any level are reachable. */
  body?: unknown;
}

/** An Error carrying the backend's structured error fields. */
export type ApiError = Error & ApiErrorFields;

/** Attach `code`/`details`/`body` to an Error so callers can branch on them. */
export const withApiErrorFields = (
  error: Error,
  fields: ApiErrorFields
): ApiError => Object.assign(error, fields);
