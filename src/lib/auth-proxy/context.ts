import type { NextRequest } from "next/server";

/** Everything one proxied auth request needs, computed once in `forward`. */
export interface AuthProxyContext {
  req: NextRequest;
  path: string[];
  /** Upper-cased HTTP method the handler forwards with. */
  method: string;
  /** The incoming request URL (drives cookie rewriting per host). */
  url: URL;
  targetUrl: string;
  cookieHeader: string;
  onchainToken: string | null;
  onchainUser: unknown | null;
  upstreamHeaders: Headers;
}
