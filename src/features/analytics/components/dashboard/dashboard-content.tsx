"use client";

import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { DashboardGallery } from "../dashboards/dashboard-gallery";
import { DashboardBody } from "./dashboard-body";
import { LockedBanner } from "./locked-banner";
import { useAnalyticsView } from "@/analytics/hooks/use-analytics-view";

/** The index's gallery, or the open dashboard: loading, missing, or its cards. */
export function DashboardContent() {
  const { isIndex, isLoading, dashboard, locked } = useAnalyticsView();
  if (isIndex) return <DashboardGallery />;
  if (isLoading) {
    return (
      <div className="an-bento">
        <Skeleton className="an-bfull h-[84px] rounded-lg" />
        <Skeleton className="an-b2 h-[280px] rounded-lg" />
        <Skeleton className="an-b1 h-[280px] rounded-lg" />
      </div>
    );
  }
  if (!dashboard) return <DashboardMissing />;
  return (
    <>
      {locked ? <LockedBanner /> : null}
      <DashboardBody dashboard={dashboard} />
    </>
  );
}

function DashboardMissing() {
  const router = useRouter();
  return (
    <div className="an-gone">
      <b>This dashboard does not exist</b>
      <p>It may have been deleted, or it was made in another browser.</p>
      <Button variant="outline" onClick={() => router.push("/analytics/all")}>
        See all dashboards
      </Button>
    </div>
  );
}
