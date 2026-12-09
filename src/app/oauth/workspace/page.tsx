import { Suspense } from "react";

import { OAuthWorkspaceView } from "@/features/oauth/components/oauth-workspace-view";

export const dynamic = "force-dynamic";

/** Hosted MCP sign-in, served to the backend's OAuth server (see features/oauth). */
export default function Page() {
  return (
    <Suspense fallback={null}>
      <OAuthWorkspaceView />
    </Suspense>
  );
}
