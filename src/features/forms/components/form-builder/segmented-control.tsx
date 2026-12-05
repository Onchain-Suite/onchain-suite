import { Label } from "@/components/ui/label";

import { cn } from "@/lib/utils";

interface SegmentedControlProps {
  label: string;
  value: string;
  options: [string, string][];
  onChange: (v: string) => void;
}

export function SegmentedControl({
  label,
  value,
  options,
  onChange,
}: SegmentedControlProps) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <div
        className="grid gap-1 rounded-lg border border-border p-0.5"
        style={{
          gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`,
        }}
      >
        {options.map(([v, l]) => (
          <button
            key={v}
            type="button"
            onClick={() => onChange(v)}
            className={cn(
              "rounded-md px-2 py-1.5 text-xs font-medium transition-colors",
              value === v
                ? "bg-muted text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {l}
          </button>
        ))}
      </div>
    </div>
  );
}
