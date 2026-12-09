import { NextResponse } from "next/server";

import { AUTH_FETCH_TIMEOUT_MS } from "./config";
import type { AuthProxyContext } from "./context";
import { forwardSetCookies } from "./cookies";

export const isOAuthAuthorizeRequest = (method: string, path: string[]) =>
  method === "GET" &&
  path.length === 2 &&
  path[0] === "oauth2" &&
  path[1] === "authorize";

/**
 * `GET /oauth2/authorize` (hosted MCP sign-in) is a top-level browser
 * navigation that the backend answers with a 302: to our workspace picker or
 * consent page, or back to the MCP client with a code. The generic proxy's
 * fetch would FOLLOW that redirect and hand the browser the target page's HTML
 * at the wrong URL, so fetch with redirect:"manual" and pass the 302 through.
 */
export const handleOAuthAuthorize = async (
  ctx: AuthProxyContext
): Promise<NextResponse> => {
  let upstream: Response;
  try {
    upstream = await fetch(ctx.targetUrl, {
      method: "GET",
      headers: ctx.upstreamHeaders,
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(AUTH_FETCH_TIMEOUT_MS),
    });
  } catch {
    return NextResponse.json(
      {
        error: "temporarily_unavailable",
        error_description: "Authentication service is unavailable",
      },
      { status: 502 }
    );
  }

  const location = upstream.headers.get("location");
  if (upstream.status >= 300 && upstream.status < 400 && location) {
    const res = NextResponse.redirect(
      new URL(location, ctx.targetUrl).toString(),
      302
    );
    forwardSetCookies(res, upstream.headers, ctx.url);
    return res;
  }

  // An error the backend renders itself (bad client_id, bad redirect_uri…).
  const res = new NextResponse(await upstream.arrayBuffer(), {
    status: upstream.status,
    headers: {
      "content-type":
        upstream.headers.get("content-type") ?? "application/json",
    },
  });
  forwardSetCookies(res, upstream.headers, ctx.url);
  return res;
};
