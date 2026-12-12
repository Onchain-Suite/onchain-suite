import { Skeleton } from "@/components/ui/skeleton";

const SecuritySkeleton = () => (
  <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
    <div className="space-y-2">
      <Skeleton className="h-3 w-40" />
      <Skeleton className="h-5 w-24 rounded-full" />
    </div>
    <div className="space-y-2">
      <Skeleton className="h-3 w-20" />
      <Skeleton className="h-5 w-48" />
    </div>
  </div>
);

export default SecuritySkeleton;
