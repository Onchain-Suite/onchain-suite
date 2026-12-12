import { Skeleton } from "@/components/ui/skeleton";

/** The wizard's shape while discover and the saved settings load. */
export function SetupSkeleton({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-label={`Reading what ${label} holds`}
      className="space-y-3"
    >
      <div className="flex gap-2">
        <Skeleton className="h-6 w-20" />
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-6 w-16" />
        <Skeleton className="h-6 w-20" />
      </div>
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-8 w-32" />
    </div>
  );
}
