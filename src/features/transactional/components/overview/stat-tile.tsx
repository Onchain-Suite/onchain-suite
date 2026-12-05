import { cn } from "@/lib/utils";

export interface StatTileProps {
  label: string;
  value: string;
  note?: string;
  tone?: "default" | "success" | "error";
}

/** One number of the Overview: a label, the value in mono, and a short note. */
export function StatTile({
  label,
  value,
  note,
  tone = "default",
}: StatTileProps) {
  return (
    <div className="rounded-xl border border-line-subtle bg-card px-4 py-3.5">
      <p className="text-[12px] font-medium tracking-[0.2px] text-ink-tertiary">
        {label}
      </p>
      <p
        className={cn(
          "mt-1 font-mono text-[28px] leading-8 font-semibold tabular-nums",
          tone === "success" && "text-success",
          tone === "error" && "text-error",
          tone === "default" && "text-foreground"
        )}
      >
        {value}
      </p>
      {note ? (
        <p className="mt-0.5 text-[12px] text-ink-tertiary">{note}</p>
      ) : null}
    </div>
  );
}
