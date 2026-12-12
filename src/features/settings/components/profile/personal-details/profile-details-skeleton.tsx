import { Skeleton } from "@/components/ui/skeleton";

const ProfileDetailsSkeleton = () => (
  <div className="space-y-6">
    <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
      <div className="space-y-2">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-5 w-40" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-3 w-12" />
        <Skeleton className="h-5 w-52" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-5 w-32" />
      </div>
    </div>
  </div>
);

export default ProfileDetailsSkeleton;
