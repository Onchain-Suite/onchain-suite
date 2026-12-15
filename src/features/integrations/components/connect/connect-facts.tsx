import { cn } from "@/lib/utils";

export interface ConnectFact {
  label: string;
  value: string;
}

export interface ConnectFactsProps {
  facts: readonly ConnectFact[];
  className?: string;
}

/**
 * A connect dialog's facts (who should connect, what we read and write) as
 * one line each, label first, so the form below stays the focus.
 */
export function ConnectFacts({ facts, className }: ConnectFactsProps) {
  const shown = facts.filter((f) => f.value.trim() !== "");
  if (shown.length === 0) return null;
  return (
    <dl className={cn("space-y-1 text-sm", className)}>
      {shown.map((f) => (
        <div key={f.label}>
          <dt className="inline font-medium text-foreground">{f.label}:</dt>{" "}
          <dd className="inline text-muted-foreground">{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}
