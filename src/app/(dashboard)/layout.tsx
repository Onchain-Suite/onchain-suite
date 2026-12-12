import type { Metadata } from "next";
import { cookies, headers } from "next/headers";

import { DashboardLayout } from "@/layout/components/dashboard-layout";
import { ProtectedLayout } from "@/lib/guard";

// Full Tailwind build; the root layout only loads the lean marketing one (TE-07).
import "@/styles/app.css";
import { RETURN_PATH_HEADER, signinUrlFor } from "@/auth/utils/signin-redirect";

// The authenticated app must never be indexed - belt-and-suspenders behind the
// robots.txt disallow. (A 401 to Googlebot can't surface a noindex, but a page
// that is ever linked or briefly reachable is still kept out of the index here.)
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function DashboardGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Read the rail state here so the server renders the sidebar in the state the
  // user left it - reading the cookie on the client would flash the wrong width.
  // Default is COLLAPSED: the rail only expands when the user has explicitly
  // opened it before (cookie === "true").
  const cookieStore = await cookies();
  const sidebarOpen = cookieStore.get("sidebar_state")?.value === "true";
  // Signed out: sign in, then back to the very page asked for (the proxy says
  // which), so a deep link like `/integrations?connect=slack` survives.
  const returnPath = (await headers()).get(RETURN_PATH_HEADER);

  return (
    <ProtectedLayout requireOrganization redirectTo={signinUrlFor(returnPath)}>
      <DashboardLayout defaultSidebarOpen={sidebarOpen}>
        {children}
      </DashboardLayout>
    </ProtectedLayout>
  );
}
