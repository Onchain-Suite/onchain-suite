import { cn } from "@/lib/utils";

interface SessionIndicatorProps {
  hasOrg: boolean;
  isLoading: boolean;
  sessionCount: number | null;
}

const SessionIndicator = ({
  hasOrg,
  isLoading,
  sessionCount,
}: SessionIndicatorProps) => {
  const count = sessionCount ?? 0;
  const label = !hasOrg
    ? "Select an organization"
    : isLoading
      ? "Checking sessions…"
      : count > 0
        ? `Connected · ${sessionCount} active session${sessionCount === 1 ? "" : "s"}`
        : "No active sessions";

  return (
    <div className="flex items-center gap-2 text-sm">
      <span
        className={cn(
          "inline-flex h-2 w-2 shrink-0 rounded-full",
          count > 0 ? "bg-success" : "bg-muted-foreground/40"
        )}
        aria-hidden="true"
      />
      <span className="text-muted-foreground">{label}</span>
    </div>
  );
};

export default SessionIndicator;
