import { Suspense } from "react";

import { OAuthSignInView } from "@/features/oauth/components/oauth-signin-view";

export const dynamic = "force-dynamic";

/** Hosted MCP sign-in, served to the backend's OAuth server (see features/oauth). */
export default function Page() {
  return (
    <Suspense fallback={null}>
      <OAuthSignInView />
    </Suspense>
  );
}
