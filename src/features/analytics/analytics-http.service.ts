import { getSelectedOrganizationId, isJsonObject } from "@/lib/utils";

/** The workspace header every analytics request carries. */
export const orgHeaders = () => {
  const org = getSelectedOrganizationId();
  return org ? { "x-org-id": org } : {};
};

/** The `{ success, data }` envelope, unwrapped once at the service boundary. */
export const unwrapEnvelope = <T>(body: unknown): T =>
  isJsonObject(body) && "data" in body ? (body.data as T) : (body as T);
