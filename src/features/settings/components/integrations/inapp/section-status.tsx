import { Skeleton } from "@/components/ui/skeleton";

interface SectionStatusProps {
  isLoading: boolean;
  /** Width class of the loading skeleton (e.g. `w-56`). */
  skeletonWidth: string;
  text: string;
}

/** The one-line summary under a section title. */
const SectionStatus = ({
  isLoading,
  skeletonWidth,
  text,
}: SectionStatusProps) => (
  <div className="mt-2 text-xs text-muted-foreground">
    {isLoading ? <Skeleton className={`h-4 ${skeletonWidth}`} /> : text}
  </div>
);

export default SectionStatus;
