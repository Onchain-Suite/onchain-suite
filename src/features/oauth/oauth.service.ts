import { apiClient } from "@/lib/api-client";
import { isJsonObject } from "@/lib/utils";

/**
 * Calls behind the hosted MCP sign-in pages. The backend's Better Auth
 * OAuth server (`/auth/oauth2/*`) does the protocol work; these pages only
 * let the member pick a workspace and approve scopes.
 */

export type Workspace = { id: string; name: string; role?: string };

export type OAuthClientInfo = {
  name: string;
  icon?: string;
  uri?: string;
};

const unwrap = (payload: unknown): unknown =>
  isJsonObject(payload) && "data" in payload ? payload.data : payload;

/** The workspaces the member belongs to. */
export async function listWorkspaces(): Promise<Workspace[]> {
  const res = await apiClient.get("/organization/list");
  let root = unwrap(res.data);
  if (isJsonObject(root) && Array.isArray(root.data)) root = root.data;
  const rows = Array.isArray(root) ? root : [];
  return rows
    .map((row) => {
      const r = isJsonObject(row) ? row : {};
      const id = r.id ?? r.organizationId;
      const name = r.name ?? r.organizationName ?? r.slug;
      return typeof id === "string"
        ? {
            id,
            name: typeof name === "string" && name ? name : "Workspace",
            role: typeof r.role === "string" ? r.role : undefined,
          }
        : null;
    })
    .filter((w): w is Workspace => w !== null);
}

/** The app asking for access, as it describes itself. */
export async function getClient(clientId: string): Promise<OAuthClientInfo> {
  const res = await apiClient.get("/auth/oauth2/public-client", {
    params: { client_id: clientId },
  });
  const c = isJsonObject(res.data) ? res.data : {};
  const str = (v: unknown) => (typeof v === "string" && v ? v : undefined);
  return {
    name: str(c.client_name) ?? str(c.name) ?? "An app",
    icon: str(c.logo_uri) ?? str(c.icon),
    uri: str(c.client_uri) ?? str(c.uri),
  };
}

const redirectUrl = (payload: unknown): string => {
  const url = isJsonObject(payload) ? payload.url : undefined;
  if (typeof url !== "string" || !url) {
    throw new Error("The sign-in service did not say where to go next");
  }
  return url;
};

/** Makes `workspaceId` the session's workspace and resumes the authorization. */
export async function chooseWorkspace(
  workspaceId: string,
  oauthQuery: string
): Promise<string> {
  await apiClient.post("/organization/set-active", {
    organizationId: workspaceId,
  });
  const res = await apiClient.post("/auth/oauth2/continue", {
    postLogin: true,
    oauth_query: oauthQuery,
  });
  return redirectUrl(res.data);
}

/** Records the member's answer; returns where the browser goes next. */
export async function answerConsent(
  accept: boolean,
  scopes: string[],
  oauthQuery: string
): Promise<string> {
  const res = await apiClient.post("/auth/oauth2/consent", {
    accept,
    ...(accept ? { scope: scopes.join(" ") } : {}),
    oauth_query: oauthQuery,
  });
  return redirectUrl(res.data);
}
