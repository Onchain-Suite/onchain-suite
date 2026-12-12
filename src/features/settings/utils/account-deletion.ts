import { isJsonObject } from "@/lib/utils";

import {
  DELETE_ACCOUNT_COPY,
  TRANSFER_OWNERSHIP_REQUIRED,
} from "@/settings/constants/danger-zone";

/** The backend error code in an axios-style error, or "" when there is none. */
export const extractErrorCode = (error: unknown): string => {
  const data = (error as { response?: { data?: unknown } }).response?.data;
  if (!isJsonObject(data)) return "";
  const nested = isJsonObject(data.error) ? data.error : data;
  const code = nested.code ?? nested.errorCode;
  return typeof code === "string" ? code : "";
};

/** The toast copy for a failed `DELETE /auth/account`. */
export function deleteAccountErrorMessage(error: unknown): string {
  const code = extractErrorCode(error);
  if (
    code === TRANSFER_OWNERSHIP_REQUIRED ||
    (error instanceof Error &&
      error.message.includes(TRANSFER_OWNERSHIP_REQUIRED))
  ) {
    return DELETE_ACCOUNT_COPY.transferOwnership;
  }
  return error instanceof Error ? error.message : DELETE_ACCOUNT_COPY.failed;
}

interface WorkspaceSource {
  id: string;
  name?: string | null;
}

export interface WorkspaceName {
  id: string;
  name: string;
}

/**
 * Every workspace this account belongs to, by trimmed name. Deleting the
 * account removes the person from ALL of them, so the dialog names them
 * (2026-11-13: a user lost access to two other teams' workspaces). Unnamed
 * workspaces are skipped.
 */
export function workspaceNames(
  organizations: readonly WorkspaceSource[] | undefined
): WorkspaceName[] {
  const names: WorkspaceName[] = [];
  for (const org of organizations ?? []) {
    const name = org.name?.trim();
    if (name) names.push({ id: org.id, name });
  }
  return names;
}
