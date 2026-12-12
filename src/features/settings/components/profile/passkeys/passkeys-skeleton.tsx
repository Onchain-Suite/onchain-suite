import { Skeleton } from "@/components/ui/skeleton";

const PasskeysSkeleton = () => (
  <div className="space-y-2">
    <Skeleton className="h-14 w-full rounded-xl" />
    <Skeleton className="h-14 w-full rounded-xl" />
  </div>
);

export default PasskeysSkeleton;
