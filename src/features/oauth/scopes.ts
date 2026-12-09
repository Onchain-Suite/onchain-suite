/**
 * What each scope an MCP client asks for means, in the member's words.
 *
 * Scopes are `<area>:<level>` and mirror the backend's agent scopes
 * (src/api-keys/agent/agent-scopes.ts). `write` implies `read`; `send` is never
 * implied, because it is the only level that reaches real people.
 */

export const IDENTITY_SCOPES = new Set([
  "openid",
  "profile",
  "email",
  "offline_access",
]);

const AREAS: Record<string, string> = {
  campaigns: "Campaigns",
  automations: "Automations",
  audience: "Contacts, lists and segments",
  forms: "Forms",
  intelligence: "Intelligence (onchain data and AI)",
  analytics: "Reports and analytics",
  templates: "Templates",
  settings: "Workspace settings",
};

interface LevelWording {
  label: string;
  detail: string;
}

const LEVELS: Record<string, LevelWording> = {
  read: { label: "View", detail: "Read only. Changes nothing." },
  write: {
    label: "Create and edit",
    detail: "Drafts and changes. Nothing is sent to anyone.",
  },
  send: {
    label: "Send and publish",
    detail:
      "Can launch campaigns and turn on automations. Reaches real people.",
  },
};

export type ScopeView = {
  scope: string;
  area: string;
  level: "read" | "write" | "send";
  label: string;
  detail: string;
};

/** The agent scopes in a request, in a stable order, with their wording. */
export function describeScopes(requested: string[]): ScopeView[] {
  const order = Object.keys(AREAS);
  const levels = ["read", "write", "send"];
  return requested
    .filter((s) => !IDENTITY_SCOPES.has(s))
    .map((scope) => {
      const [area, level] = scope.split(":");
      if (!AREAS[area] || !LEVELS[level]) return null;
      return {
        scope,
        area: AREAS[area],
        level: level as ScopeView["level"],
        label: `${LEVELS[level].label}: ${AREAS[area]}`,
        detail: LEVELS[level].detail,
      };
    })
    .filter((v): v is ScopeView => v !== null)
    .sort(
      (a, b) =>
        order.indexOf(a.scope.split(":")[0]) -
          order.indexOf(b.scope.split(":")[0]) ||
        levels.indexOf(a.level) - levels.indexOf(b.level)
    );
}

/** Read is on by default; write and send are opt-in. */
export function defaultSelected(views: ScopeView[]): Set<string> {
  return new Set(views.filter((v) => v.level === "read").map((v) => v.scope));
}
