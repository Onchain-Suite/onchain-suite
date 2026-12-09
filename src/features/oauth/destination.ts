/**
 * Where the browser goes after the member answers: the client's redirect_uri
 * from the signed authorize query, which the backend has already matched
 * against the client's registration. Apps register themselves (open dynamic
 * client registration), so the name they give is unchecked; the destination
 * is what tells a member who actually receives the access.
 */
export interface Destination {
  /** What to show: a host, or a plain description for local apps. */
  label: string;
  /** known: a host or app scheme we recognise; local: loopback; unknown: anything else. */
  kind: "known" | "local" | "unknown";
}

const KNOWN_HOSTS = [
  "claude.ai",
  "claude.com",
  "anthropic.com",
  "chatgpt.com",
  "openai.com",
  "grok.com",
  "x.ai",
  "vscode.dev",
  "github.com",
  "cursor.com",
  "trae.ai",
];

const KNOWN_SCHEMES: Record<string, string> = {
  "cursor:": "the Cursor app",
  "trae:": "the Trae app",
  "vscode:": "VS Code",
  "vscode-insiders:": "VS Code Insiders",
  "windsurf:": "the Windsurf app",
};

const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

const isKnownHost = (host: string) =>
  KNOWN_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));

export function describeDestination(
  redirectUri: string | null | undefined
): Destination | null {
  if (!redirectUri) return null;
  let url: URL;
  try {
    url = new URL(redirectUri);
  } catch {
    return null;
  }
  if (url.protocol === "http:" || url.protocol === "https:") {
    const host = url.hostname.toLowerCase();
    if (LOOPBACK.has(host)) {
      return { label: "an app on this computer", kind: "local" };
    }
    return { label: host, kind: isKnownHost(host) ? "known" : "unknown" };
  }
  const app = KNOWN_SCHEMES[url.protocol.toLowerCase()];
  return app
    ? { label: app, kind: "known" }
    : { label: `an app (${url.protocol.replace(/:$/, "")})`, kind: "unknown" };
}
