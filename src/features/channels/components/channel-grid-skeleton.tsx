import { FramePanel } from "@/components/reui/frame";
import { Skeleton } from "@/components/ui/skeleton";

const PLACEHOLDERS = [0, 1, 2, 3];

/** The channel grid while readiness loads, card for card in the same layout. */
export function ChannelGridSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
      {PLACEHOLDERS.map((i) => (
        <FramePanel key={i} className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-3 pb-1">
            <Skeleton className="size-10 rounded-md" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-3 w-40 max-w-full" />
          </div>
          <Skeleton className="h-8 w-20 rounded-lg" />
        </FramePanel>
      ))}
    </div>
  );
}
