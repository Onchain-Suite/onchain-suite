import { memo } from "react";

import { Skeleton } from "@/components/ui/skeleton";

/** Placeholder for a settings card's toggle-and-field body while it loads. */
export const SettingsFormSkeleton = memo(function SettingsFormSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-6 w-full max-w-sm rounded-lg" />
      <Skeleton className="h-10 w-48 rounded-lg" />
    </div>
  );
});
