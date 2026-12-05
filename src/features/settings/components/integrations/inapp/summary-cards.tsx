import { Skeleton } from "@/components/ui/skeleton";

interface SummaryCardsProps {
  keysLoading: boolean;
  hasKeys: boolean;
  originsLoading: boolean;
  originCount: number;
}

const SummaryCards = ({
  keysLoading,
  hasKeys,
  originsLoading,
  originCount,
}: SummaryCardsProps) => (
  <div className="grid gap-3 sm:grid-cols-2">
    <div className="rounded-xl border border-border/60 bg-background/60 p-4">
      <div className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
        Publishable keys
      </div>
      <div className="mt-2 text-sm text-foreground">
        {keysLoading ? (
          <Skeleton className="h-5 w-24" />
        ) : hasKeys ? (
          "Configured"
        ) : (
          "Not available yet"
        )}
      </div>
    </div>
    <div className="rounded-xl border border-border/60 bg-background/60 p-4">
      <div className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
        Allowed origins
      </div>
      <div className="mt-2 text-sm text-foreground">
        {originsLoading ? (
          <Skeleton className="h-5 w-16" />
        ) : (
          `${originCount} added`
        )}
      </div>
    </div>
  </div>
);

export default SummaryCards;
