import { Skeleton } from "@/components/ui/skeleton";

const SKELETON_KEYS = ["a", "b"] as const;

/** Two row-height placeholders while an account settings list loads. */
export function RosterSkeleton() {
  return (
    <div className="space-y-3">
      {SKELETON_KEYS.map((k) => (
        <Skeleton key={k} className="h-12 w-full rounded-xl" />
      ))}
    </div>
  );
}
