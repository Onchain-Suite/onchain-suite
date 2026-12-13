import { Skeleton } from "@/components/ui/skeleton";

import { AUDIT_SKELETON_KEYS } from "@/settings/constants/audit";

export function AuditSkeleton() {
  return (
    <div className="space-y-3">
      {AUDIT_SKELETON_KEYS.map((key) => (
        <Skeleton key={key} className="h-12 w-full rounded-lg" />
      ))}
    </div>
  );
}
