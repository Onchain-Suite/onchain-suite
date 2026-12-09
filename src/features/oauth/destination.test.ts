import { describe, expect, it } from "vitest";

import { describeDestination } from "./destination";

describe("describeDestination", () => {
  it.each([
    ["https://claude.ai/api/mcp/auth_callback", "claude.ai", "known"],
    [
      "https://chatgpt.com/connector_platform_oauth_redirect",
      "chatgpt.com",
      "known",
    ],
    ["https://grok.com/oauth/callback", "grok.com", "known"],
    ["cursor://anysphere.cursor-retrieval/oauth/cb", "the Cursor app", "known"],
    ["trae://mcp/oauth/callback", "the Trae app", "known"],
    ["http://localhost:53682/callback", "an app on this computer", "local"],
    ["http://127.0.0.1:1455/auth/callback", "an app on this computer", "local"],
    ["https://claude.ai.evil.example/cb", "claude.ai.evil.example", "unknown"],
    ["https://notclaude.ai/cb", "notclaude.ai", "unknown"],
    ["myapp://cb", "an app (myapp)", "unknown"],
  ])("%s → %s (%s)", (uri, label, kind) => {
    expect(describeDestination(uri)).toEqual({ label, kind });
  });

  it("has nothing to say without a valid redirect", () => {
    expect(describeDestination(null)).toBeNull();
    expect(describeDestination("not a url")).toBeNull();
  });
});
