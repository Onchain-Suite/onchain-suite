import { redirect } from "next/navigation";

import { IntegrationsPage } from "@/features/integrations/pages";
import { legacyEmailLogRedirect } from "@/features/transactional/utils/routes";

export const dynamic = "force-dynamic";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Email logs moved to Transactional. Old links and bookmarks to
  // `/integrations?tab=emails` land on the log, not on Sources.
  const target = legacyEmailLogRedirect(await searchParams);
  if (target) redirect(target);
  return <IntegrationsPage />;
}
