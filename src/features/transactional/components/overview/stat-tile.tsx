import { cn } from "@/lib/utils";

/** One number of the Overview: a label, the value in mono, and a short note. */
export function StatTile({
  label,
  value,
  note,
  tone = "default",
}: {
  label: string;
  value: string;
  note?: string;
  tone?: "default" | "success" | "error";
}) {
  return (
    <div className="rounded-xl border border-(--border-subtle) bg-card px-4 py-3.5">
      <p className="text-[12px] font-medium tracking-[0.2px] text-(--text-tertiary)">
        {label}
      </p>
      <p
        className={cn(
          "mt-1 font-mono text-[28px] leading-8 font-semibold tabular-nums",
          tone === "success" && "text-(--status-success-text)",
          tone === "error" && "text-(--status-error-text)",
          tone === "default" && "text-(--text-primary)"
        )}
      >
        {value}
      </p>
      {note ? (
        <p className="mt-0.5 text-[12px] text-(--text-tertiary)">{note}</p>
      ) : null}
    </div>
  );
}
